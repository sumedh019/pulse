package com.sarvaksh.pulse.model;

import lombok.Data;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;
import java.time.Instant;

@Data
@Document(collection = "devices")
public class Device {

    @Id
    private String deviceId;
    private String type;
    private String status;
    private String currentZone;
    private Instant lastSeen;
}