package com.sarvaksh.pulse.service;

import com.sarvaksh.pulse.model.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

@Slf4j
@Service
@RequiredArgsConstructor
public class WebSocketPublisher {

    private final SimpMessagingTemplate messagingTemplate;

    public void publishTelemetry(Telemetry t) {
        messagingTemplate.convertAndSend("/topic/telemetry", t);
        log.debug("WS published telemetry for {}", t.getDeviceId());
    }

    public void publishAlert(Alert a) {
        messagingTemplate.convertAndSend("/topic/alerts", a);
        log.debug("WS published alert: {}", a.getType());
    }

    public void publishZoneEvent(ZoneEvent ze) {
        messagingTemplate.convertAndSend("/topic/zones", ze);
        log.debug("WS published zone event for {}", ze.getDeviceId());
    }

    public void publishNetworkMetric(NetworkMetric nm) {
        messagingTemplate.convertAndSend("/topic/network", nm);
        log.debug("WS published network metric for {}", nm.getDeviceId());
    }

    public void publishCameraSensor(CameraSensor cs) {
        messagingTemplate.convertAndSend("/topic/cameras", cs);
        log.debug("WS published camera sensor for {}", cs.getCameraId());
    }

    public void publishGenericSensor(GenericSensorReading gsr) {
        messagingTemplate.convertAndSend("/topic/sensors", gsr);
        log.debug("WS published generic sensor for {} type {}", gsr.getDeviceId(), gsr.getSensorType());
    }
}