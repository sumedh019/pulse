package com.sarvaksh.pulse.controller;

import com.sarvaksh.pulse.model.CameraSensor;
import com.sarvaksh.pulse.repository.CameraSensorRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/cameras")
@RequiredArgsConstructor
public class CameraController {

    private final CameraSensorRepository cameraSensorRepository;

    @GetMapping
    public List<CameraSensor> getAllCameraSensors() {
        return cameraSensorRepository.findAll();
    }

    @GetMapping("/{id}/sensor")
    public ResponseEntity<CameraSensor> getLatestSensor(@PathVariable String id) {
        CameraSensor cs = cameraSensorRepository.findTopByCameraIdOrderByTimestampDesc(id);
        return cs != null ? ResponseEntity.ok(cs) : ResponseEntity.notFound().build();
    }

    @GetMapping("/{id}/history")
    public List<CameraSensor> getSensorHistory(@PathVariable String id) {
        return cameraSensorRepository.findByCameraId(id);
    }
}