package com.sarvaksh.pulse.service;

import com.sarvaksh.pulse.model.ZoneEvent;
import com.sarvaksh.pulse.repository.ZoneEventRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
public class ZoneService {

    private final ZoneEventRepository zoneEventRepository;

    public List<ZoneEvent> getDevicesInZone(String zone) {
        return zoneEventRepository.findByZone(zone);
    }

    public ZoneEvent getLatestZoneForDevice(String deviceId) {
        return zoneEventRepository.findTopByDeviceIdOrderByTimestampDesc(deviceId);
    }

    public List<ZoneEvent> getAllZoneEvents() {
        return zoneEventRepository.findAll();
    }
}