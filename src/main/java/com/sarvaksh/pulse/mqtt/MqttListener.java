package com.sarvaksh.pulse.mqtt;

import com.fasterxml.jackson.databind.JsonNode;
import com.sarvaksh.pulse.service.IngestionService;
import jakarta.annotation.PostConstruct;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.eclipse.paho.client.mqttv3.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

@Slf4j
@Component
@RequiredArgsConstructor
public class MqttListener {

    private final MqttClient mqttClient;
    private final MessageParser messageParser;
    private final IngestionService ingestionService;

    @Value("${mqtt.topics.wearable}")
    private String wearableTopic;

    @PostConstruct
    public void subscribe() throws MqttException {
        mqttClient.subscribe(wearableTopic, 1, this::handleMessage);
        log.info("Subscribed to MQTT topic: {}", wearableTopic);
    }

    private void handleMessage(String topic, MqttMessage message) {
        String payload = new String(message.getPayload());
        log.debug("Received on [{}]: {}", topic, payload);

        JsonNode json = messageParser.parse(payload);
        if (json == null) return;

        MessageType type = messageParser.detectType(json);
        log.debug("Detected message type: {}", type);

        switch (type) {
            case TELEMETRY      -> ingestionService.handleTelemetry(json);
            case NETWORK_METRIC -> ingestionService.handleNetworkMetric(json);
            case ZONE_EVENT     -> ingestionService.handleZoneEvent(json);
            case CAMERA_SENSOR  -> ingestionService.handleCameraSensor(json);
            case GENERIC_SENSOR -> ingestionService.handleGenericSensor(json);
            default             -> log.warn("Unknown message type for payload: {}", payload);
        }
    }
}