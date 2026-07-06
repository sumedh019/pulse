package com.sarvaksh.pulse.mqtt;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

@Slf4j
@Component
@RequiredArgsConstructor
public class MessageParser {

    private final ObjectMapper objectMapper;

    public JsonNode parse(String payload) {
        try {
            return objectMapper.readTree(payload);
        } catch (Exception e) {
            log.error("Failed to parse MQTT payload: {}", e.getMessage());
            return null;
        }
    }

    public MessageType detectType(JsonNode json) {
        if (json == null) return MessageType.UNKNOWN;

        // Generic sensor — any device that explicitly declares sensor_type
        if (json.has("sensor_type")) {
            return MessageType.GENERIC_SENSOR;
        }

        // Camera sensor box — camera_id present
        if (json.has("camera_id")) {
            return MessageType.CAMERA_SENSOR;
        }

        // Wearable: peer discovery / mesh
        if (json.has("peer_count") && json.has("discovered_peers")) {
            return MessageType.NETWORK_METRIC;
        }

        // Wearable: router/gateway connection event
        if (json.has("router_mac") && json.has("status")) {
            return MessageType.ZONE_EVENT;
        }

        // Wearable: full telemetry / vitals
        if (json.has("heart_rate") && json.has("spo2")) {
            return MessageType.TELEMETRY;
        }

        log.warn("Could not detect message type for payload: {}", json);
        return MessageType.UNKNOWN;
    }
}