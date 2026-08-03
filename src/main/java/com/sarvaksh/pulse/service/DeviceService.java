package com.sarvaksh.pulse.service;

import com.sarvaksh.pulse.model.Device;
import com.sarvaksh.pulse.repository.DeviceRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.Instant;

@Slf4j
@Service
@RequiredArgsConstructor
public class DeviceService {

    private final DeviceRepository deviceRepository;

    public void updateDevice(String deviceId, String status, String zone) {
        Device device = deviceRepository.findById(deviceId)
                .orElse(new Device());

        device.setDeviceId(deviceId);
        device.setStatus(status);
        device.setCurrentZone(zone);
        device.setLastSeen(Instant.now());

        deviceRepository.save(device);
        log.debug("Updated device: {} | status: {} | zone: {}", deviceId, status, zone);
    }

    public void markOffline(String deviceId) {
        deviceRepository.findById(deviceId).ifPresent(device -> {
            device.setStatus("offline");
            deviceRepository.save(device);
            log.info("Device marked offline: {}", deviceId);
        });
    }
}