# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**Pulse** is an IoT monitoring platform for underground mines and industrial facilities (built under the `sarvaksh` brand). It ingests real-time wearable sensor data (heart rate, SpO2, temperature, fall detection), environmental readings (CO, CH4), camera feeds, and network mesh metrics from IoT devices — then surfaces them in a live React dashboard.

## Repository Layout

```
pulse/                  ← Spring Boot backend (Maven)
  src/main/java/com/sarvaksh/pulse/
    config/             ← MqttConfig, WebSocketConfig, JacksonConfig
    mqtt/               ← MqttListener, MessageParser, MessageType
    service/            ← IngestionService, AlertEngine, DeviceService, WebSocketPublisher, ...
    controller/         ← REST controllers (DeviceController, AlertController, ...)
    model/              ← MongoDB documents (Device, Telemetry, Alert, ...)
    repository/         ← Spring Data MongoDB repositories
  src/main/resources/
    application.yml     ← base config (profiles default to dev)
    application-dev.yml ← localhost MongoDB/MQTT, DEBUG logging
    application-prod.yml ← env-var-driven (MONGO_URI, MQTT_URL, etc.)
frontend/               ← React 19 + Vite 8 SPA
  src/
    services/           ← Api.js (axios), Websocket.js (STOMP/SockJS)
    store/              ← Zustand stores (deviceStore, alertStore, zoneStore, ...)
    hooks/              ← useWebSocket.jsx (single STOMP connection, mounted at App root)
    pages/              ← Overview, MineMapPage, AlertsPage, DevicesPage, CameraViewPage, DataLogsPage
    components/         ← NavBar, AlertFeed, MineMap, MinerDetailPanel, CameraView, ...
```

## Commands

### Backend (run from repo root)

```bash
# Run in dev mode (requires local MongoDB on :27017 and MQTT broker on :1883)
./mvnw spring-boot:run

# Build jar
./mvnw package -DskipTests

# Run tests
./mvnw test

# Run a single test class
./mvnw test -Dtest=PulseApplicationTests

# Run production jar
java -jar target/pulse-0.0.1-SNAPSHOT.jar --spring.profiles.active=prod
```

### Frontend (run from `frontend/`)

```bash
npm install         # first time
npm run dev         # dev server on :5173
npm run build       # production build
npm run lint        # oxlint
npm run preview     # preview production build
```

## Architecture: Data Flow

```
IoT Device → MQTT broker (tcp://localhost:1883)
                ↓
          MqttListener         subscribes to "wearables/#"
                ↓
          MessageParser        detects MessageType enum
                ↓
          IngestionService     @Async handlers per type
            ├── save to MongoDB
            ├── DeviceService.updateDevice() — upsert device status/zone
            ├── AlertEngine.evaluateTelemetry() — threshold checks → Alert
            └── WebSocketPublisher — pushes to STOMP topic

STOMP topics: /topic/telemetry, /topic/alerts, /topic/zones,
              /topic/network, /topic/cameras, /topic/sensors
                ↓
          Frontend useWebSocket hook (mounted once in App.jsx)
            └── routes to Zustand stores per topic
```

## Key Architectural Decisions

- **MQTT message types** are dispatched by `MessageParser.detectType()` — adding a new sensor type means adding a `MessageType` enum value, detection logic in `MessageParser`, and a handler in `IngestionService`.
- **Alert thresholds** are hardcoded constants in `AlertEngine` (SpO2 < 90%, HR > 120 / < 40 bpm, temp > 39.5°C, fall flag). All alerts also push over WebSocket via `WebSocketPublisher.publishAlert()`.
- **`GenericSensorReading`** uses a `Map<String, Double> readings` field — no hardcoded field names — to accommodate arbitrary sensor types.
- **WebSocket** uses STOMP over SockJS (`/ws` endpoint). The frontend connects once in `useWebSocket` and multiplexes per-device subscriptions via an in-memory listener registry (`deviceListenersRef`).
- **Frontend state** is entirely Zustand — no Redux. Stores are fed exclusively from WebSocket in real-time; REST (`Api.js`) is used only for initial page loads and mutations (ACK alerts, RTSP relay control, layout CRUD).
- **CORS** is profile-driven: dev allows `http://localhost:3000`, prod reads from `${CORS_ORIGINS}`.
- The frontend dev server proxies `/api` and `/ws` to the Spring Boot backend (check `vite.config.js` for proxy config if it exists).

## Infrastructure Dependencies

| Service | Dev default | Prod env var |
|---|---|---|
| MongoDB | `localhost:27017/pulse_db` | `MONGO_URI` |
| MQTT broker | `tcp://localhost:1883` | `MQTT_URL` / `MQTT_USERNAME` / `MQTT_PASSWORD` |
| MediaMTX (RTSP) | `rtsp://localhost:8554` | `MEDIAMTX_RTSP_URL` |

## Models (MongoDB Collections)

`MongoConfig` auto-creates time-series collections (`telemetry`, `network_metrics`, `zone_events`, `camera_sensors`, `generic_sensors`) on startup and adds a TTL index on `alerts`.

**Runtime/sensor:**
- `Device` — device registry, status (`online`/`offline`), current zone, lastSeen
- `Telemetry` — heart rate, SpO2, temperature, HRV, steps, stress, fall alert, WiFi RSSI, peer RSSI
- `Alert` — severity (`WARNING`/`CRITICAL`), type (`FALL`/`SPO2`/`HEART_RATE`/`TEMPERATURE`), acknowledged flag
- `NetworkMetric` — peer count, discovered peers with RSSI
- `ZoneEvent` — zone transitions with router MAC and RSSI
- `CameraSensor` — temperature, humidity, CO level, CH4 level per camera
- `GenericSensorReading` — flexible `Map<String, Double>` readings keyed by sensor type

**Mine map layout (persisted via `LayoutController`):**
- `ZoneDefinition`, `TunnelDefinition`, `CameraDefinition` — CRUD under `/api/layout/*`; deleting a zone cascades to its tunnels and cameras

## Camera Video Pipeline

Cameras stream UDP MPEG-TS → `RtspRelayService` spawns `ffmpeg` child processes → re-publishes RTSP to MediaMTX → browsers consume WebRTC via `http://localhost:8889/<cameraId>/whep`.

`RtspController` exposes `/api/rtsp/start`, `/api/rtsp/stop`, `/api/rtsp/active` to manage relay processes.

## Frontend Dev Proxy

The Vite dev server proxies `/api` and `/ws` to `http://localhost:8080`, so the frontend at `:5173` (or `:3000`) talks to the Spring Boot backend without CORS issues during development.