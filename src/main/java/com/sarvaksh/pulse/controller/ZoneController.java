package com.sarvaksh.pulse.controller;

import com.sarvaksh.pulse.model.ZoneEvent;
import com.sarvaksh.pulse.repository.ZoneEventRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/zones")
@RequiredArgsConstructor
public class ZoneController {

    private final ZoneEventRepository zoneEventRepository;

    @GetMapping
    public List<ZoneEvent> getAllZoneEvents() {
        return zoneEventRepository.findAllByOrderByTimestampDesc();
    }

    @GetMapping("/{zone}/devices")
    public List<ZoneEvent> getDevicesInZone(@PathVariable String zone) {
        return zoneEventRepository.findByZone(zone);
    }

    @GetMapping("/{deviceId}/latest")
    public ResponseEntity<ZoneEvent> getLatestZoneForDevice(@PathVariable String deviceId) {
        ZoneEvent ze = zoneEventRepository.findTopByDeviceIdOrderByTimestampDesc(deviceId);
        return ze != null ? ResponseEntity.ok(ze) : ResponseEntity.notFound().build();
    }
}