package com.sarvaksh.pulse.model;

import lombok.Data;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;
import java.time.Instant;

@Data
@Document(collection = "telemetry")
public class Telemetry {

    @Id
    private String id;
    private String deviceId;
    private Instant timestamp;

    //Employee vitals
    private Double heartRate;
    private Double spo2;
    private Double temperature;
    private Double hrv;
    private Integer steps;
    private String stress;
    private Boolean fallAlert;

    //signal
    private Integer wifiRssi;
    private String nearestWearable;
    private Integer peerRssi;

    //location
    private String place;
}