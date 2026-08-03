package com.sarvaksh.pulse.controller;

import com.sarvaksh.pulse.model.GenericSensorReading;
import com.sarvaksh.pulse.repository.GenericSensorRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/sensors")
@RequiredArgsConstructor
public class GenericSensorController {

    private final GenericSensorRepository genericSensorRepository;

    /**
     * Latest reading per device — used by the frontend on initial load.
     * Efficient: single aggregation instead of returning all documents.
     */
    @GetMapping("/latest")
    public List<GenericSensorReading> getLatestPerDevice() {
        return genericSensorRepository.findLatestPerDevice();
    }

    /** All readings for every generic sensor device (use sparingly). */
    @GetMapping
    public List<GenericSensorReading> getAllReadings() {
        return genericSensorRepository.findAll();
    }

    /** All readings for a specific device. */
    @GetMapping("/{deviceId}")
    public List<GenericSensorReading> getByDevice(@PathVariable String deviceId) {
        return genericSensorRepository.findByDeviceId(deviceId);
    }

    /** Latest reading for a specific device. */
    @GetMapping("/{deviceId}/latest")
    public ResponseEntity<GenericSensorReading> getLatestByDevice(@PathVariable String deviceId) {
        return genericSensorRepository.findTopByDeviceIdOrderByTimestampDesc(deviceId)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    /** All readings for a sensor type (e.g. DUST, GAS, MACHINE). */
    @GetMapping("/type/{sensorType}")
    public List<GenericSensorReading> getByType(@PathVariable String sensorType) {
        return genericSensorRepository.findBySensorType(sensorType);
    }

    /** Latest reading for a sensor type. */
    @GetMapping("/type/{sensorType}/latest")
    public ResponseEntity<GenericSensorReading> getLatestByType(@PathVariable String sensorType) {
        return genericSensorRepository.findTopBySensorTypeOrderByTimestampDesc(sensorType)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }
}