package com.sarvaksh.pulse.model;

import lombok.Data;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

@Data
@Document(collection = "alert_thresholds")
public class AlertThreshold {

    @Id
    private String id;

    private String sensorType;   // TELEMETRY, CAMERA_SENSOR, GENERIC_SENSOR
    private String fieldName;    // heartRate, spo2, temperature, fallAlert, etc.
    private String operator;     // GT, LT, GTE, LTE, EQ
    private Double thresholdValue; // numeric value (for EQ on booleans: 1.0 = true, 0.0 = false)
    private String severity;     // CRITICAL, WARNING, INFO
    private String message;      // e.g. "Heart rate too high: {value} bpm"
}