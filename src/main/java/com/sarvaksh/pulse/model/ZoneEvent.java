package com.sarvaksh.pulse.model;

import lombok.Data;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;
import java.time.Instant;

@Data
@Document(collection = "zone_events")
public class ZoneEvent {

    @Id
    private String id;
    private String deviceId;
    private Instant timestamp;
    private String zone;
    private String routerMac;
    private Integer rssi;
    private String status;    // "connected"
}
