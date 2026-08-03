package com.sarvaksh.pulse.model;

import lombok.Data;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

@Data
@Document(collection = "camera_sensors")
public class CameraSensor {

    @Id
    private String id;

    // Device ID from MQTT payload
    private String device;

    // Optional if mapped later
    private String cameraId;

    private String zone;

    private Instant timestamp;

    // Environmental sensor values
    private Double temperature;
    private Double humidity;
    private Double pressure;

    // Optional sensors (keep them for future hardware)
    private Double coLevel;
    private Double ch4Level;
}