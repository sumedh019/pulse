package com.sarvaksh.pulse.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.sarvaksh.pulse.model.*;
import com.sarvaksh.pulse.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Slf4j
@Service
@RequiredArgsConstructor
public class IngestionService {

    private final WebSocketPublisher webSocketPublisher;
    private final TelemetryRepository telemetryRepository;
    private final NetworkMetricRepository networkMetricRepository;
    private final ZoneEventRepository zoneEventRepository;
    private final CameraSensorRepository cameraSensorRepository;
    private final GenericSensorRepository genericSensorRepository;
    private final DeviceService deviceService;
    private final AlertEngine alertEngine;
    private final CameraSensorService cameraSensorService;

    // ── Telemetry ────────────────────────────────────────────
    @Async
    public void handleTelemetry(JsonNode json) {
        try {
            Telemetry t = new Telemetry();
            t.setDeviceId(json.path("device_id").asText());
            t.setTimestamp(Instant.now());
            t.setHeartRate(json.path("heart_rate").asDouble());
            t.setSpo2(json.path("spo2").asDouble());
            t.setTemperature(json.path("temperature").asDouble());
            t.setHrv(json.path("hrv").asDouble());
            t.setSteps(json.path("steps").asInt());
            t.setStress(json.path("stress").asText());
            t.setFallAlert(json.path("fall_alert").asBoolean());
            t.setWifiRssi(json.path("wifi_rssi").asInt());
            t.setPlace(json.path("place").asText());
            t.setNearestWearable(json.path("nearest_wearable").asText());
            t.setPeerRssi(json.path("peer_rssi").asInt());

            telemetryRepository.save(t);
            log.debug("Saved telemetry for device: {}", t.getDeviceId());

            deviceService.updateDevice(t.getDeviceId(), "online", t.getPlace());
            alertEngine.evaluateTelemetry(t);
            webSocketPublisher.publishTelemetry(t);

        } catch (Exception e) {
            log.error("Error handling telemetry: {}", e.getMessage(), e);
        }
    }

    // ── Network Metric ───────────────────────────────────────
    @Async
    public void handleNetworkMetric(JsonNode json) {
        try {
            NetworkMetric nm = new NetworkMetric();
            nm.setDeviceId(json.path("device_id").asText());
            nm.setTimestamp(Instant.now());
            nm.setPeerCount(json.path("peer_count").asInt());

            List<NetworkMetric.PeerInfo> peers = new ArrayList<>();
            JsonNode peersNode = json.path("discovered_peers");
            if (peersNode.isArray()) {
                for (JsonNode peer : peersNode) {
                    NetworkMetric.PeerInfo info = new NetworkMetric.PeerInfo();
                    info.setId(peer.path("id").asText());
                    info.setRssi(peer.path("rssi").asInt());
                    peers.add(info);
                }
            }
            nm.setDiscoveredPeers(peers);

            networkMetricRepository.save(nm);
            log.debug("Saved network metric for device: {}", nm.getDeviceId());
            webSocketPublisher.publishNetworkMetric(nm);

        } catch (Exception e) {
            log.error("Error handling network metric: {}", e.getMessage(), e);
        }
    }

    // ── Zone Event ───────────────────────────────────────────
    @Async
    public void handleZoneEvent(JsonNode json) {
        try {
            ZoneEvent ze = new ZoneEvent();
            ze.setDeviceId(json.path("device_id").asText());
            ze.setTimestamp(Instant.now());
            ze.setZone(json.path("place").asText());
            ze.setRouterMac(json.path("router_mac").asText());
            ze.setRssi(json.path("rssi").asInt());
            ze.setStatus(json.path("status").asText());

            zoneEventRepository.save(ze);
            log.debug("Saved zone event for device: {}", ze.getDeviceId());

            deviceService.updateDevice(ze.getDeviceId(), "online", ze.getZone());
            webSocketPublisher.publishZoneEvent(ze);

        } catch (Exception e) {
            log.error("Error handling zone event: {}", e.getMessage(), e);
        }
    }

    // ── Camera Sensor ─────────────────────────────────────────
    // Routes through CameraSensorService.ingest() so AlertEngine
    // evaluates CAMERA_SENSOR thresholds on every reading.
    @Async
    public void handleCameraSensor(JsonNode json) {
        try {
            CameraSensor cs = new CameraSensor();
            cs.setCameraId(json.path("camera_id").asText());
            cs.setZone(json.path("zone").asText());
            cs.setTimestamp(Instant.now());
            cs.setTemperature(json.path("temperature").asDouble());
            cs.setHumidity(json.path("humidity").asDouble());
            cs.setCoLevel(json.path("co_level").asDouble());
            cs.setCh4Level(json.path("ch4_level").asDouble());

            cameraSensorService.ingest(cs);   // saves + evaluates thresholds
            log.debug("Ingested camera sensor data for camera: {}", cs.getCameraId());
            webSocketPublisher.publishCameraSensor(cs);

        } catch (Exception e) {
            log.error("Error handling camera sensor: {}", e.getMessage(), e);
        }
    }

    // ── Generic Sensor ───────────────────────────────────────
    @Async
    public void handleGenericSensor(JsonNode json) {
        try {
            GenericSensorReading gsr = new GenericSensorReading();
            gsr.setDeviceId(json.path("device_id").asText());
            gsr.setSensorType(json.path("sensor_type").asText());
            gsr.setZone(json.path("zone").asText());
            gsr.setTimestamp(Instant.now());

            // Store every key in "readings" as-is — no hardcoded field names
            Map<String, Double> readings = new HashMap<>();
            JsonNode readingsNode = json.path("readings");
            if (readingsNode.isObject()) {
                readingsNode.fields().forEachRemaining(entry ->
                        readings.put(entry.getKey(), entry.getValue().asDouble()));
            }
            gsr.setReadings(readings);

            genericSensorRepository.save(gsr);
            log.debug("Saved generic sensor reading for device: {} type: {}",
                    gsr.getDeviceId(), gsr.getSensorType());

            webSocketPublisher.publishGenericSensor(gsr);

        } catch (Exception e) {
            log.error("Error handling generic sensor: {}", e.getMessage(), e);
        }
    }
}