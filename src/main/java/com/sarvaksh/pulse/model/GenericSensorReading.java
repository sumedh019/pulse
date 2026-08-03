package com.sarvaksh.pulse.model;

import lombok.Data;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;
import java.util.Map;

@Data
@Document(collection = "generic_sensors")
public class GenericSensorReading {

    @Id
    private String id;

    private String deviceId;
    private String sensorType;
    private String zone;
    private Instant timestamp;

    /** All sensor-specific readings stored as-is — no hardcoded field names. */
    private Map<String, Double> readings;
}