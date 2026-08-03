package com.sarvaksh.pulse.config;

import org.eclipse.paho.client.mqttv3.MqttClient;
import org.eclipse.paho.client.mqttv3.MqttConnectOptions;
import org.eclipse.paho.client.mqttv3.MqttException;
import org.eclipse.paho.client.mqttv3.persist.MemoryPersistence;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
@EnableConfigurationProperties(MqttProperties.class)
public class MqttConfig {

    private final MqttProperties properties;

    public MqttConfig(MqttProperties properties) {
        this.properties = properties;
    }

    @Bean
    public MqttClient mqttClient() throws MqttException {
        MqttProperties.Broker broker = properties.broker();

        MqttClient client = new MqttClient(
                broker.url(),
                broker.clientId(),
                new MemoryPersistence()
        );

        MqttConnectOptions options = new MqttConnectOptions();
        options.setCleanSession(true);
        options.setAutomaticReconnect(true);
        options.setConnectionTimeout(10);

        if (broker.username() != null && !broker.username().isEmpty()) {
            options.setUserName(broker.username());
            options.setPassword(broker.password().toCharArray());
        }

        client.connect(options);
        return client;
    }
}