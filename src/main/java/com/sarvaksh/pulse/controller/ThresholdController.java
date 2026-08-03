package com.sarvaksh.pulse.controller;

import com.sarvaksh.pulse.model.AlertThreshold;
import com.sarvaksh.pulse.service.ThresholdService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/thresholds")
@RequiredArgsConstructor
public class ThresholdController {

    private final ThresholdService thresholdService;

    @GetMapping
    public List<AlertThreshold> getAll() {
        return thresholdService.getAllThresholds();
    }

    @GetMapping("/{sensorType}")
    public List<AlertThreshold> getBySensorType(@PathVariable String sensorType) {
        return thresholdService.getThresholds(sensorType);
    }

    @PostMapping
    public AlertThreshold create(@RequestBody AlertThreshold threshold) {
        return thresholdService.save(threshold);
    }

    @PutMapping("/{id}")
    public AlertThreshold update(@PathVariable String id, @RequestBody AlertThreshold threshold) {
        threshold.setId(id);
        return thresholdService.save(threshold);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable String id) {
        thresholdService.delete(id);
        return ResponseEntity.noContent().build();
    }
}