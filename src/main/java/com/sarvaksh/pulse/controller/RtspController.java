package com.sarvaksh.pulse.controller;

import com.sarvaksh.pulse.rtsp.RtspRelayService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/rtsp")
@RequiredArgsConstructor
public class RtspController {

    private final RtspRelayService rtspRelayService;

    // ── Relay ─────────────────────────────────────────────────────────────────

    @PostMapping("/start")
    public ResponseEntity<String> start(@RequestParam String cameraId,
                                        @RequestParam int udpPort) {
        rtspRelayService.startRelay(cameraId, udpPort);
        return ResponseEntity.ok("Relay started for " + cameraId + " on port " + udpPort);
    }

    @PostMapping("/stop")
    public ResponseEntity<String> stop(@RequestParam String cameraId) {
        rtspRelayService.stopRelay(cameraId);
        return ResponseEntity.ok("Relay stopped for " + cameraId);
    }

    @GetMapping("/active")
    public Map<String, Integer> getActive() {
        return rtspRelayService.getActiveCameras();
    }

    // ── Recording ─────────────────────────────────────────────────────────────

    @PostMapping("/record/start")
    public ResponseEntity<String> recordStart(@RequestParam String cameraId) {
        String path = rtspRelayService.startRecording(cameraId);
        if (path == null) {
            return ResponseEntity.badRequest()
                    .body("Cannot start recording — relay not active or already recording for: " + cameraId);
        }
        return ResponseEntity.ok("Recording started: " + path);
    }

    @PostMapping("/record/stop")
    public ResponseEntity<String> recordStop(@RequestParam String cameraId) {
        String path = rtspRelayService.stopRecording(cameraId);
        if (path == null) {
            return ResponseEntity.badRequest()
                    .body("No active recording for: " + cameraId);
        }
        return ResponseEntity.ok("Recording saved: " + path);
    }

    @GetMapping("/record/active")
    public Map<String, String> getActiveRecordings() {
        return rtspRelayService.getActiveRecordings();
    }
}