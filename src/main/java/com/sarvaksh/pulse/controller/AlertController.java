package com.sarvaksh.pulse.controller;

import com.sarvaksh.pulse.model.Alert;
import com.sarvaksh.pulse.repository.AlertRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/alerts")
@RequiredArgsConstructor
public class AlertController {

    private final AlertRepository alertRepository;

    @GetMapping
    public List<Alert> getAllAlerts() {
        return alertRepository.findAll();
    }

    @GetMapping("/unacked")
    public List<Alert> getUnacknowledged() {
        return alertRepository.findByAcknowledgedFalseOrderByTimestampDesc();
    }

    @PutMapping("/{id}/ack")
    public ResponseEntity<Alert> acknowledge(@PathVariable String id) {
        return alertRepository.findById(id).map(alert -> {
            alert.setAcknowledged(true);
            alertRepository.save(alert);
            return ResponseEntity.ok(alert);
        }).orElse(ResponseEntity.notFound().build());
    }
}