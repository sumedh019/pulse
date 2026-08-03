package com.sarvaksh.pulse.service;

import com.sarvaksh.pulse.model.Alert;
import com.sarvaksh.pulse.model.AlertThreshold;
import com.sarvaksh.pulse.model.CameraSensor;
import com.sarvaksh.pulse.model.Telemetry;
import com.sarvaksh.pulse.repository.AlertRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Slf4j
@Service
@RequiredArgsConstructor
public class AlertEngine {

    private final AlertRepository alertRepository;
    private final WebSocketPublisher webSocketPublisher;
    private final ThresholdService thresholdService;

    // ── Telemetry ─────────────────────────────────────────────────────────────

    public void evaluateTelemetry(Telemetry t) {
        Map<String, Object> fields = new HashMap<>();
        fields.put("heartRate",   t.getHeartRate());
        fields.put("spo2",        t.getSpo2());
        fields.put("temperature", t.getTemperature());
        fields.put("hrv",         t.getHrv());
        fields.put("steps",       t.getSteps());
        fields.put("fallAlert",   t.getFallAlert());
        fields.put("wifiRssi",    t.getWifiRssi());
        fields.values().removeIf(v -> v == null);

        List<AlertThreshold> triggered = thresholdService.evaluate("TELEMETRY", fields);
        for (AlertThreshold threshold : triggered) {
            String message = buildMessage(threshold, fields);
            saveAlert(t.getDeviceId(), threshold.getSeverity(),
                    threshold.getFieldName().toUpperCase(), message, t.getPlace());
        }
    }

    // ── Camera Sensor ─────────────────────────────────────────────────────────

    public void evaluateCameraSensor(CameraSensor c) {
        Map<String, Object> fields = new HashMap<>();
        fields.put("temperature", c.getTemperature());
        fields.put("humidity",    c.getHumidity());
        fields.put("coLevel",     c.getCoLevel());
        fields.put("ch4Level",    c.getCh4Level());
        fields.values().removeIf(v -> v == null);

        List<AlertThreshold> triggered = thresholdService.evaluate("CAMERA_SENSOR", fields);
        for (AlertThreshold threshold : triggered) {
            String message = buildMessage(threshold, fields);
            // Use cameraId as deviceId so alerts are traceable to the camera
            saveAlert(c.getCameraId(), threshold.getSeverity(),
                    threshold.getFieldName().toUpperCase(), message, c.getZone());
        }
    }

    // ── Shared helpers ────────────────────────────────────────────────────────

    private String buildMessage(AlertThreshold threshold, Map<String, Object> fields) {
        if (threshold.getMessage() != null && !threshold.getMessage().isBlank()) {
            Object val = fields.get(threshold.getFieldName());
            return threshold.getMessage().replace("{value}", val != null ? val.toString() : "?");
        }
        Object val = fields.get(threshold.getFieldName());
        return threshold.getFieldName() + " " + threshold.getOperator()
                + " " + threshold.getThresholdValue()
                + " (actual: " + (val != null ? val : "?") + ")";
    }

    private void saveAlert(String deviceId, String severity,
                           String type, String message, String zone) {
        Alert alert = new Alert();
        alert.setDeviceId(deviceId);
        alert.setSeverity(severity);
        alert.setType(type);
        alert.setMessage(message);
        alert.setZone(zone);
        alert.setTimestamp(Instant.now());
        alert.setAcknowledged(false);

        alertRepository.save(alert);
        webSocketPublisher.publishAlert(alert);
        log.info("ALERT [{}] {} - {}", severity, deviceId, message);
    }
}