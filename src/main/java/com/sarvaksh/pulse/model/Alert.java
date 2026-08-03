package com.sarvaksh.pulse.model;

import lombok.Data;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;
import java.time.Instant;

@Data
@Document(collection = "alerts")
public class Alert {

    @Id
    private String id;
    private String deviceId;
    private Instant timestamp;
    private String severity;
    private String type;
    private String message;
    private Boolean acknowledged;
    private String zone;
}

