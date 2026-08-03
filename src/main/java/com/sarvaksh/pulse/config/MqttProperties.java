package com.sarvaksh.pulse.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.util.List;

/**
 * Binds the entire `mqtt:` block of application.yml in one place.
 *
 * Adding or removing MQTT topics requires ONLY editing the
 * `mqtt.topics` list in application.yml — no Java changes, ever.
 *
 * Immutable (record + constructor binding), so config cannot be
 * mutated at runtime by accident.
 */
@ConfigurationProperties(prefix = "mqtt")
public record MqttProperties(
        Broker broker,
        List<String> topics
) {
    public record Broker(
            String url,
            String clientId,
            String username,
            String password
    ) {}
}