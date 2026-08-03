package com.sarvaksh.pulse.mqtt;

import com.fasterxml.jackson.databind.JsonNode;
import com.sarvaksh.pulse.config.MqttProperties;
import com.sarvaksh.pulse.service.IngestionService;
import jakarta.annotation.PostConstruct;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.eclipse.paho.client.mqttv3.MqttClient;
import org.eclipse.paho.client.mqttv3.MqttException;
import org.eclipse.paho.client.mqttv3.MqttMessage;
import org.springframework.stereotype.Component;

@Slf4j
@Component
@RequiredArgsConstructor
public class MqttListener {

    private final MqttClient mqttClient;
    private final MessageParser messageParser;
    private final IngestionService ingestionService;
    private final MqttProperties mqttProperties;

    @PostConstruct
    public void subscribe() throws MqttException {
        var topics = mqttProperties.topics();

        if (topics == null || topics.isEmpty()) {
            throw new IllegalStateException(
                    "No MQTT topics configured — mqtt.topics in application.yml must contain at least one topic");
        }

        for (String topic : topics) {
            mqttClient.subscribe(topic, 1, this::handleMessage);
            log.info("Subscribed to MQTT topic: {}", topic);
        }
        log.info("MQTT subscriptions active: {} topic(s)", topics.size());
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