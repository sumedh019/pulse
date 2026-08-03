package com.sarvaksh.pulse.controller;

import com.sarvaksh.pulse.model.NetworkMetric;
import com.sarvaksh.pulse.model.Telemetry;
import com.sarvaksh.pulse.repository.NetworkMetricRepository;
import com.sarvaksh.pulse.repository.TelemetryRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.List;

@RestController
@RequestMapping("/api/metrics")
@RequiredArgsConstructor
public class MetricsController {

    private final TelemetryRepository telemetryRepository;
    private final NetworkMetricRepository networkMetricRepository;

    @GetMapping("/{deviceId}/latest")
    public ResponseEntity<Telemetry> getLatestTelemetry(@PathVariable String deviceId) {
        Telemetry t = telemetryRepository.findTopByDeviceIdOrderByTimestampDesc(deviceId);
        return t != null ? ResponseEntity.ok(t) : ResponseEntity.notFound().build();
    }

    @GetMapping("/{deviceId}/network/latest")
    public ResponseEntity<NetworkMetric> getLatestNetwork(@PathVariable String deviceId) {
        NetworkMetric nm = networkMetricRepository.findTopByDeviceIdOrderByTimestampDesc(deviceId);
        return nm != null ? ResponseEntity.ok(nm) : ResponseEntity.notFound().build();
    }

    @GetMapping("/{deviceId}/history")
    public ResponseEntity<List<Telemetry>> getTelemetryHistory(
            @PathVariable String deviceId,
            @RequestParam String from,
            @RequestParam String to,
            @RequestParam(defaultValue = "500") int limit) {
        Instant fromInstant = Instant.parse(from);
        Instant toInstant   = Instant.parse(to);
        List<Telemetry> results = telemetryRepository
                .findByDeviceIdAndTimestampBetween(deviceId, fromInstant, toInstant);
        if (results.size() > limit) results = results.subList(0, limit);
        return ResponseEntity.ok(results);
    }
}