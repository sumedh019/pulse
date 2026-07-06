package com.sarvaksh.pulse.rtsp;

import jakarta.annotation.PreDestroy;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.io.File;
import java.nio.file.Paths;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

@Slf4j
@Service
public class RtspRelayService {

    // cameraId -> udpPort
    private final Map<String, Integer> activeCameras = new ConcurrentHashMap<>();

    // cameraId -> ffmpeg relay Process
    private final Map<String, Process> ffmpegProcesses = new ConcurrentHashMap<>();

    // cameraId -> ffmpeg recording Process
    private final Map<String, Process> recordingProcesses = new ConcurrentHashMap<>();

    // cameraId -> output file path
    private final Map<String, String> recordingPaths = new ConcurrentHashMap<>();

    private final ExecutorService executor = Executors.newCachedThreadPool();

    @Value("${pulse.mediamtx.rtsp-url:rtsp://localhost:8554}")
    private String mediaMtxRtspBase;

    @Value("${pulse.recording.output-dir:recordings}")
    private String recordingOutputDir;

    // ── Relay ─────────────────────────────────────────────────────────────────

    public void startRelay(String cameraId, int udpPort) {
        if (activeCameras.containsKey(cameraId)) {
            log.warn("Relay already running for camera: {}", cameraId);
            return;
        }
        activeCameras.put(cameraId, udpPort);
        executor.submit(() -> runRelay(cameraId, udpPort));
        log.info("Started UDP relay for camera: {} on port {}", cameraId, udpPort);
    }

    public void stopRelay(String cameraId) {
        // Stop recording first if active
        if (recordingProcesses.containsKey(cameraId)) {
            stopRecording(cameraId);
        }
        activeCameras.remove(cameraId);
        Process p = ffmpegProcesses.remove(cameraId);
        if (p != null && p.isAlive()) {
            p.destroy();
            log.info("Killed ffmpeg relay process for camera: {}", cameraId);
        }
        log.info("Stopped relay for camera: {}", cameraId);
    }

    public Map<String, Integer> getActiveCameras() {
        return activeCameras;
    }

    private void runRelay(String cameraId, int udpPort) {
        log.info("[UDP] Relay thread started for camera: {} on port {}", cameraId, udpPort);

        String rtspPublishUrl = mediaMtxRtspBase + "/" + cameraId;

        while (activeCameras.containsKey(cameraId)) {
            Process ffmpeg = null;
            try {
                ProcessBuilder pb = new ProcessBuilder(
                        "ffmpeg",
                        "-loglevel",   "error",
                        "-fflags",     "nobuffer",
                        "-flags",      "low_delay",
                        "-f",          "mpegts",
                        "-i",          "udp://0.0.0.0:" + udpPort + "?fifo_size=5000000",
                        "-c:v",        "copy",
                        "-an",
                        "-f",          "rtsp",
                        "-rtsp_transport", "tcp",
                        rtspPublishUrl
                );
                pb.redirectErrorStream(true);
                ffmpeg = pb.start();
                ffmpegProcesses.put(cameraId, ffmpeg);

                log.info("[UDP] ffmpeg started: udp://0.0.0.0:{} → {}", udpPort, rtspPublishUrl);
                ffmpeg.waitFor();
                log.warn("[UDP] ffmpeg exited for camera: {}", cameraId);

            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                log.warn("[UDP] Relay interrupted for camera: {}", cameraId);
                break;
            } catch (Exception e) {
                log.error("[UDP] Relay error for camera: {} — {}", cameraId, e.getMessage());
            } finally {
                if (ffmpeg != null && ffmpeg.isAlive()) ffmpeg.destroy();
                ffmpegProcesses.remove(cameraId);
            }

            if (activeCameras.containsKey(cameraId)) {
                try { Thread.sleep(3000); } catch (InterruptedException ie) {
                    Thread.currentThread().interrupt();
                    break;
                }
            }
        }
        log.info("[UDP] Relay thread ended for camera: {}", cameraId);
    }

    // ── Recording ─────────────────────────────────────────────────────────────

    /**
     * Start server-side recording for a camera.
     * Pulls from MediaMTX RTSP stream and writes to an .mp4 file.
     * The relay must already be running (stream must exist in MediaMTX).
     *
     * @return the output file path, or null if already recording / relay not active
     */
    public String startRecording(String cameraId) {
        if (!activeCameras.containsKey(cameraId)) {
            log.warn("[REC] Cannot record — relay not running for camera: {}", cameraId);
            return null;
        }
        if (recordingProcesses.containsKey(cameraId)) {
            log.warn("[REC] Already recording camera: {}", cameraId);
            return recordingPaths.get(cameraId);
        }

        // Ensure output directory exists
        File dir = Paths.get(recordingOutputDir).toFile();
        if (!dir.exists()) dir.mkdirs();

        String timestamp = LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyyMMdd_HHmmss"));
        String filename  = cameraId + "_" + timestamp + ".mp4";
        String outputPath = Paths.get(recordingOutputDir, filename).toAbsolutePath().toString();

        String rtspSourceUrl = mediaMtxRtspBase + "/" + cameraId;

        try {
            ProcessBuilder pb = new ProcessBuilder(
                    "ffmpeg",
                    "-loglevel",      "error",
                    "-rtsp_transport","tcp",
                    "-i",             rtspSourceUrl,
                    "-c:v",           "copy",
                    "-an",
                    "-movflags",      "+faststart",
                    outputPath
            );
            pb.redirectErrorStream(true);
            Process proc = pb.start();
            recordingProcesses.put(cameraId, proc);
            recordingPaths.put(cameraId, outputPath);

            // Log when recording process exits unexpectedly
            executor.submit(() -> {
                try {
                    proc.waitFor();
                    log.info("[REC] Recording process ended for camera: {}", cameraId);
                } catch (InterruptedException e) {
                    Thread.currentThread().interrupt();
                }
            });

            log.info("[REC] Recording started: {} → {}", rtspSourceUrl, outputPath);
            return outputPath;

        } catch (Exception e) {
            log.error("[REC] Failed to start recording for camera: {} — {}", cameraId, e.getMessage());
            return null;
        }
    }

    /**
     * Stop server-side recording for a camera.
     * Sends SIGTERM to ffmpeg so it finalises the MP4 container properly.
     *
     * @return the path of the completed recording file, or null if not recording
     */
    public String stopRecording(String cameraId) {
        Process proc = recordingProcesses.remove(cameraId);
        String path  = recordingPaths.remove(cameraId);

        if (proc == null) {
            log.warn("[REC] No active recording for camera: {}", cameraId);
            return null;
        }

        if (proc.isAlive()) {
            proc.destroy();   // SIGTERM — lets ffmpeg flush and close the MP4
            try { proc.waitFor(); } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
            log.info("[REC] Recording stopped for camera: {} → {}", cameraId, path);
        }

        return path;
    }

    /** Returns a map of cameraId → output file path for all active recordings. */
    public Map<String, String> getActiveRecordings() {
        return recordingPaths;
    }

    // ── Shutdown ──────────────────────────────────────────────────────────────

    @PreDestroy
    public void shutdown() {
        log.info("Shutting down UDP relay service...");

        // Stop all recordings gracefully first
        recordingProcesses.values().forEach(p -> { if (p.isAlive()) p.destroy(); });
        recordingProcesses.clear();
        recordingPaths.clear();

        activeCameras.clear();
        ffmpegProcesses.values().forEach(p -> { if (p.isAlive()) p.destroy(); });
        ffmpegProcesses.clear();
        executor.shutdownNow();
    }
}