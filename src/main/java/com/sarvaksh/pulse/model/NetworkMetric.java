package com.sarvaksh.pulse.model;

import lombok.Data;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;
import java.time.Instant;

@Data
@Document(collection = "network_metrics")
public class NetworkMetric {

    @Id
    private String id;
    private String deviceId;
    private Instant timestamp;
    private Integer peerCount;
    private java.util.List<PeerInfo> discoveredPeers;

    @Data
    public static class PeerInfo {
        private String id;
        private Integer rssi;
    }
}