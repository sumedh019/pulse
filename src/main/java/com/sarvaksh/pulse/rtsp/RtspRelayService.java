package com.sarvaksh.pulse.rtsp;

import jakarta.annotation.PreDestroy;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.io.BufferedReader;
import java.io.File;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Paths;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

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

    // ── Helpers ───────────────────────────────────────────────────────────────

    /**
     * Drains a process's combined stdout/stderr and logs each line.
     * MUST be attached to every ffmpeg process we spawn: with
     * redirectErrorStream(true), an unread pipe can fill up and block ffmpeg
     * mid-stream. It also gives us ffmpeg's actual error messages in the
     * backend log (previously exits were logged with no reason — this made
     * failures like "bind failed: address in use" invisible).
     */
    private void drainProcessOutput(Process proc, String tag, String cameraId) {
        executor.submit(() -> {
            try (BufferedReader reader = new BufferedReader(
                    new InputStreamReader(proc.getInputStream(), StandardCharsets.UTF_8))) {
                String line;
                while ((line = reader.readLine()) != null) {
                    log.warn("[{}][ffmpeg][{}] {}", tag, cameraId, line);
                }
            } catch (Exception ignored) {
                // stream closes when the process exits — expected
            }
        });
    }

    /**
     * Gracefully stop an ffmpeg process by writing 'q' to its stdin —
     * ffmpeg's interactive quit command. Unlike Process.destroy(), this works
     * identically on Windows (where destroy() is a hard TerminateProcess that
     * kills ffmpeg mid-write and leaves MP4s without a moov atom → unplayable).
     * Falls back to destroy()/destroyForcibly() if ffmpeg doesn't exit in time.
     */
    private void gracefulStop(Process proc, String tag, String cameraId) {
        if (proc == null || !proc.isAlive()) return;
        try {
            OutputStream stdin = proc.getOutputStream();
            stdin.write('q');
            stdin.flush();
            if (proc.waitFor(10, TimeUnit.SECONDS)) {
                log.info("[{}] ffmpeg exited gracefully for camera: {}", tag, cameraId);
                return;
            }
            log.warn("[{}] ffmpeg did not exit within 10s for camera: {} — destroying", tag, cameraId);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        } catch (Exception e) {
            log.warn("[{}] Graceful stop failed for camera: {} — {} — destroying", tag, cameraId, e.getMessage());
        }
        proc.destroy();
        try {
            if (!proc.waitFor(5, TimeUnit.SECONDS)) proc.destroyForcibly();
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            proc.destroyForcibly();
        }
    }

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
            gracefulStop(p, "UDP", cameraId);
            log.info("Stopped ffmpeg relay process for camera: {}", cameraId);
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
                drainProcessOutput(ffmpeg, "UDP", cameraId);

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
                // Use the two-arg remove: only destroys if stopRelay() hasn't
                // already claimed and killed this exact process instance.
                // Prevents the race where stopRelay() gets null from the map
                // and skips gracefulStop(), leaving ffmpeg alive on the UDP port.
                if (ffmpeg != null) {
                    boolean weOwnIt = ffmpegProcesses.remove(cameraId, ffmpeg);
                    if (weOwnIt && ffmpeg.isAlive()) {
                        ffmpeg.destroy();
                    }
                }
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
     * Output uses fragmented MP4 (-movflags +frag_keyframe+empty_moov):
     * the file is playable up to the last written fragment even if the
     * process is killed hard or the server crashes mid-recording. For a
     * safety audit trail, recordings must survive crashes.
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
                    "-movflags",      "+frag_keyframe+empty_moov",
                    outputPath
            );
            pb.redirectErrorStream(true);
            Process proc = pb.start();
            recordingProcesses.put(cameraId, proc);
            recordingPaths.put(cameraId, outputPath);
            drainProcessOutput(proc, "REC", cameraId);

            // Log when recording process exits (and clean up state if it
            // exits on its own, e.g. stream loss — otherwise a dead entry
            // blocks future recordings for this camera)
            executor.submit(() -> {
                try {
                    proc.waitFor();
                    log.info("[REC] Recording process ended for camera: {}", cameraId);
                    recordingProcesses.remove(cameraId, proc);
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
     * Sends 'q' to ffmpeg's stdin so it finalises the MP4 cleanly on all
     * platforms (Process.destroy() on Windows is a hard kill that corrupts
     * the file), with destroy() as a timeout fallback.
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

        gracefulStop(proc, "REC", cameraId);
        log.info("[REC] Recording stopped for camera: {} → {}", cameraId, path);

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

        // Stop all recordings gracefully first so MP4s are finalised
        recordingProcesses.forEach((cameraId, p) -> gracefulStop(p, "REC", cameraId));
        recordingProcesses.clear();
        recordingPaths.clear();

        activeCameras.clear();
        ffmpegProcesses.values().forEach(p -> { if (p.isAlive()) p.destroy(); });
        ffmpegProcesses.clear();
        executor.shutdownNow();
    }
}