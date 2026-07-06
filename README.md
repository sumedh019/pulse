# PULSE — Personnel Safety Monitoring System

**Developed by:** Sarvaksh Communications Technologies  
**Purpose:** Real-time monitoring of mining personnel safety via wearable sensors and IP cameras  
**Stack:** Java 17 + Spring Boot 3 · MongoDB · React 18 · MQTT · WebRTC

---

## Table of Contents

1. [What PULSE Does](#what-pulse-does)
2. [Architecture Overview](#architecture-overview)
3. [Prerequisites](#prerequisites)
4. [Project Structure](#project-structure)
5. [Installation](#installation)
6. [Running the Application](#running-the-application)
7. [Configuration](#configuration)
8. [Camera Setup](#camera-setup)
9. [MQTT Payload Reference](#mqtt-payload-reference)
10. [Alert Thresholds](#alert-thresholds)
11. [Production Deployment](#production-deployment)
12. [Troubleshooting](#troubleshooting)

---

## What PULSE Does

PULSE ingests data from two sources in real time:

- **Wearable devices (ESP32)** worn by miners stream health and location data over MQTT — heart rate, SpO₂, body temperature, HRV, fall detection, and WiFi-RSSI-based zone positioning
- **IP cameras** in each mining zone stream live video and environmental sensor readings (CO, CH₄, temperature, humidity)

Everything is displayed on a live web dashboard:

| Page | What you see |
|---|---|
| **Overview** | Live alert feed, online device count, critical alerts badge |
| **Mine Map** | Dynamic zone map with miner positions, zone health coloring, click-through to miner vitals |
| **Alerts** | Active and historical alerts with severity filters, zone filters, ACK system, configurable thresholds |
| **Devices** | Device registry with online/offline status, battery, RSSI — click a device to see live vitals charts |
| **Cameras** | Live video feeds (WebRTC), environmental sensor readings per zone, server-side recording |
| **Data Logs** | Historical telemetry with date range picker, device filter, CSV export |

**Key design principles:**
- No sensor field names are hardcoded — any new sensor type works automatically
- All zone, tunnel, and camera definitions come from MongoDB, editable via the UI
- All alert thresholds are configurable via the UI — nothing is hardcoded

---

## Architecture Overview

```
ESP32 Wearables
      │  MQTT (wearables/#)
      ▼
 Mosquitto Broker ──► Spring Boot Backend (port 8080)
                              │
                    ┌─────────┼─────────┐
                    │         │         │
                 MongoDB   WebSocket  REST API
                (pulse_db)  (STOMP)   (/api/*)
                              │
                              ▼
                       React Frontend (port 3000)

IP Cameras (UDP MPEG-TS H.264)
      │
      ▼
  ffmpeg ──► MediaMTX (RTSP :8554) ──► WebRTC WHEP ──► Browser
```

**Data pipelines are fully isolated** — MQTT sensor data and video never share infrastructure.

---

## Prerequisites

Install all of the following before running PULSE.

### Required

| Tool | Minimum Version | Download |
|---|---|---|
| Java JDK | 17 | https://adoptium.net |
| Maven | 3.8 | https://maven.apache.org |
| Node.js | 18 | https://nodejs.org |
| MongoDB | 6.0 | https://www.mongodb.com/try/download/community |
| Mosquitto (MQTT broker) | 2.x | https://mosquitto.org/download |
| ffmpeg | 5.0+ | https://ffmpeg.org/download.html |
| MediaMTX | latest | https://github.com/bluenviron/mediamtx/releases |

### Verify installations

```bash
java -version
mvn -version
node -version
mongod --version
mosquitto -v
ffmpeg -version
```

All commands must resolve without errors. `ffmpeg` must be on the system PATH.

---

## Project Structure

```
pulse/
├── src/
│   └── main/
│       ├── java/com/sarvaksh/pulse/
│       │   ├── config/         # MongoDB, MQTT, WebSocket, CORS, Jackson config
│       │   ├── controller/     # REST endpoints (alerts, devices, cameras, layout,
│       │   │                   #   metrics, sensors, thresholds, rtsp, zones)
│       │   ├── model/          # MongoDB document models
│       │   ├── mqtt/           # MQTT listener and message parser
│       │   ├── repository/     # Spring Data MongoDB repositories
│       │   ├── rtsp/           # UDP→ffmpeg→MediaMTX relay service
│       │   └── service/        # Business logic (ingestion, alerts, devices,
│       │                       #   zones, cameras, generic sensors, thresholds)
│       └── resources/
│           ├── application.yml         # Base config
│           ├── application-dev.yml     # Dev overrides
│           └── application-prod.yml   # Production overrides
├── frontend/
│   └── src/
│       ├── components/     # NavBar, MineMap, AlertFeed, DeviceRegistry,
│       │                   #   CameraView, GenericSensorPanel, ThresholdPanel
│       ├── hooks/          # useWebSocket (STOMP connection — instantiated once)
│       ├── pages/          # Overview, MineMapPage, AlertsPage, DevicesPage,
│       │                   #   CameraViewPage, DataLogsPage
│       ├── services/       # api.js (Axios), websocket.js (STOMP)
│       └── store/          # Zustand stores (devices, alerts, zones, cameras,
│                           #   genericSensors, layout)
├── pom.xml
└── README.md
```

---

## Installation

### 1. Clone the repository

```bash
git clone <repository-url>
cd pulse
```

### 2. Install frontend dependencies

```bash
cd frontend
npm install
cd ..
```

### 3. Configure MediaMTX

Download MediaMTX and place `mediamtx` (or `mediamtx.exe` on Windows) and its `mediamtx.yml` config file in any folder. The default config works out of the box — no changes needed for development.

---

## Running the Application

Start each component in a separate terminal, in this order.

### Terminal 1 — MongoDB

```bash
# Linux / Mac
mongod --dbpath /var/data/mongodb

# Windows
mongod --dbpath C:\data\db
```

MongoDB must be accessible at `localhost:27017`. On first run, PULSE automatically creates the `pulse_db` database, all required collections (including time-series collections), TTL indexes, and seeds default alert thresholds.

### Terminal 2 — Mosquitto MQTT Broker

```bash
mosquitto
```

Runs on `localhost:1883`. No authentication required for development.

### Terminal 3 — MediaMTX

```bash
# Linux / Mac
./mediamtx

# Windows
mediamtx.exe
```

Runs RTSP on port `8554` and WebRTC WHEP on port `8889`.

### Terminal 4 — Spring Boot Backend

```bash
cd pulse
mvn spring-boot:run
```

Backend starts on `http://localhost:8080`. Watch the logs — you should see:

```
MongoDB collections initialized.
MQTT client connected to tcp://localhost:1883
Started PulseApplication in X seconds
```

### Terminal 5 — React Frontend

```bash
cd pulse/frontend
npm run dev
```

Frontend starts on `http://localhost:3000`.

### Open the dashboard

Navigate to **http://localhost:3000** in any modern browser (Chrome recommended for WebRTC).

---

## Configuration

All configuration lives in `src/main/resources/application.yml`.

### Base configuration

```yaml
spring:
  mongodb:
    uri: mongodb://localhost:27017/pulse_db

server:
  port: 8080

mqtt:
  broker:
    url: tcp://localhost:1883
    client-id: pulse-backend
    username: ""
    password: ""
  topics:
    wearable: "wearables/#"

pulse:
  data:
    retention-days: 30          # Alerts older than this are auto-deleted
  cors:
    allowed-origins: http://localhost:3000
  mediamtx:
    rtsp-url: rtsp://localhost:8554
  recording:
    output-dir: recordings      # Relative to working directory, or use absolute path
```

### Production overrides (`application-prod.yml`)

```yaml
pulse:
  data:
    retention-days: 90
  cors:
    allowed-origins: https://your-domain.com
  recording:
    output-dir: /var/pulse/recordings
```

Activate with: `java -jar pulse.jar --spring.profiles.active=prod`

---

## Camera Setup

PULSE uses a UDP push pipeline — cameras send video to the server, not the other way around.

### Pipeline

```
IP Camera
  └─► encodes H.264 as MPEG-TS
  └─► pushes over UDP to server port (e.g. 6767)
        └─► ffmpeg (spawned by PULSE backend)
              └─► RTSP publish to MediaMTX at rtsp://localhost:8554/{cameraId}
                    └─► WebRTC WHEP served to browser at http://localhost:8889/{cameraId}/whep
```

### Adding a camera

1. Go to **Mine Map** → **Edit Layout**
2. Click **Add Camera**, enter:
    - Camera ID (e.g. `cam_zone_a`)
    - Zone it belongs to
    - UDP port the camera pushes to (e.g. `6767`)
3. Save the layout
4. Go to the **Cameras** page
5. Select the camera and click **▶ Start Relay**

### Recording

Click **⏺ Record** (visible only when relay is active) to start server-side recording. ffmpeg pulls from MediaMTX RTSP and saves an `.mp4` file to the configured `pulse.recording.output-dir`. Click **Stop Recording** to finalise the file.

File naming: `{cameraId}_{yyyyMMdd_HHmmss}.mp4`

### Camera sensor box

Cameras can also push environmental readings (CO, CH₄, temperature, humidity) over MQTT in addition to video. These appear in the sensor panel on the Cameras page and trigger alerts when they breach configured thresholds.

---

## MQTT Payload Reference

PULSE subscribes to topic `wearables/#`. Message type is auto-detected by field presence.

### Telemetry (wearable vitals)

```json
{
  "device_id": "wearable_003",
  "place": "ZONE A (Main Router)",
  "wifi_rssi": -48,
  "heart_rate": 76.8,
  "spo2": 88.0,
  "temperature": 38.5,
  "hrv": 251.7,
  "steps": 0,
  "stress": "LOW",
  "fall_alert": false,
  "nearest_wearable": "wearable_002",
  "peer_rssi": -42
}
```

### Mesh / Peer Discovery

```json
{
  "device_id": "wearable_003",
  "peer_count": 2,
  "discovered_peers": [
    { "id": "wearable_002", "rssi": -42 },
    { "id": "wearable_004", "rssi": -50 }
  ]
}
```

### Zone / Router Event

```json
{
  "device_id": "wearable_002",
  "place": "ZONE A (Main Router)",
  "router_mac": "3C:64:CF:A6:5B:B9",
  "rssi": -31,
  "status": "connected"
}
```

### Camera Environmental Sensor

```json
{
  "camera_id": "cam_zone_a",
  "zone": "ZONE A",
  "temperature": 32.1,
  "humidity": 65.0,
  "co_level": 12.5,
  "ch4_level": 0.3
}
```

### Generic Sensor (any new sensor type — no code changes needed)

```json
{
  "device_id": "dust_sensor_01",
  "sensor_type": "DUST",
  "zone": "ZONE C",
  "readings": {
    "pm2_5": 35.2,
    "pm10": 67.4,
    "visibility": 12.5
  }
}
```

Any keys inside `readings` are stored and displayed automatically.

---

## Alert Thresholds

All alert thresholds are stored in MongoDB and configurable via the UI — nothing is hardcoded.

### Default thresholds (seeded on first run)

| Sensor Type | Field | Condition | Severity |
|---|---|---|---|
| TELEMETRY | heartRate | < 40 bpm | CRITICAL |
| TELEMETRY | heartRate | > 120 bpm | WARNING |
| TELEMETRY | spo2 | < 90% | WARNING |
| TELEMETRY | temperature | > 39.5°C | WARNING |
| TELEMETRY | fallAlert | = true | CRITICAL |
| CAMERA_SENSOR | temperature | > 40°C | WARNING |
| CAMERA_SENSOR | coLevel | > 50 ppm | CRITICAL |
| CAMERA_SENSOR | ch4Level | > 1% | CRITICAL |
| CAMERA_SENSOR | humidity | > 90% | WARNING |

### Managing thresholds

Go to **Alerts** → click **⚙ Thresholds** (top right). From the panel you can:
- View all active rules
- Edit any rule inline
- Add new rules for any sensor type and field
- Delete rules with confirmation

### Supported operators

`GT` (greater than) · `LT` (less than) · `GTE` · `LTE` · `EQ`

For boolean fields (e.g. `fallAlert`): use `EQ` with value `1.0` for true, `0.0` for false.

### Message templates

Use `{value}` in the message field to include the actual reading:
```
CO level dangerous: {value} ppm
```

---

## Production Deployment

### Build artifacts

```bash
# Backend JAR
cd pulse
mvn clean package -DskipTests
# Output: target/pulse-0.0.1-SNAPSHOT.jar

# Frontend static bundle
cd pulse/frontend
npm run build
# Output: frontend/dist/
```

### Run on Ubuntu server

```bash
# Backend
java -jar target/pulse-0.0.1-SNAPSHOT.jar --spring.profiles.active=prod

# Frontend — serve with Nginx
# Copy frontend/dist/ to /var/www/pulse/
# Configure Nginx to serve dist/ and proxy /api/ and /ws/ to localhost:8080
```

### Nginx configuration (example)

```nginx
server {
    listen 80;
    server_name your-domain.com;

    root /var/www/pulse;
    index index.html;

    # React SPA — all routes fallback to index.html
    location / {
        try_files $uri $uri/ /index.html;
    }

    # Proxy REST API to Spring Boot
    location /api/ {
        proxy_pass http://localhost:8080;
        proxy_set_header Host $host;
    }

    # Proxy WebSocket (STOMP over SockJS)
    location /ws/ {
        proxy_pass http://localhost:8080;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "Upgrade";
        proxy_set_header Host $host;
    }
}
```

### Run as a systemd service

```ini
# /etc/systemd/system/pulse.service
[Unit]
Description=PULSE Safety Monitor
After=network.target mongod.service

[Service]
User=pulse
WorkingDirectory=/opt/pulse
ExecStart=java -jar /opt/pulse/pulse.jar --spring.profiles.active=prod
Restart=on-failure
RestartSec=10

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl enable pulse
sudo systemctl start pulse
sudo systemctl status pulse
```

---

## Troubleshooting

### White screen on `localhost:3000`

Open browser DevTools → Console. A module import error means a frontend file is missing or has a wrong path. Check that all `.jsx` files are in the correct directories.

### No MQTT data arriving

- Confirm Mosquitto is running: `mosquitto -v`
- Confirm your device is publishing to topic `wearables/` (any subtopic)
- Check backend logs for `MQTT client connected`
- Verify broker URL in `application.yml` matches your setup

### Camera stream not loading

1. Confirm the camera is pushing UDP MPEG-TS to the configured port
2. Confirm MediaMTX is running
3. Click **▶ Start Relay** on the Cameras page — the relay must be started manually
4. Check backend logs for `[UDP] ffmpeg started`
5. `ffmpeg` must be on the system PATH — run `ffmpeg -version` to verify

### MongoDB collections not created

The collections are created on application startup via `ApplicationReadyEvent`. Check the backend logs for `MongoDB collections initialized`. If you see errors, confirm MongoDB is running and accessible at `localhost:27017`.

### Alerts not firing for camera sensors

If you already had thresholds seeded (TELEMETRY only), the CAMERA_SENSOR defaults were skipped. Add them manually via **Alerts → ⚙ Thresholds**, or drop the `alert_thresholds` collection in MongoDB Compass and restart the backend to reseed all defaults.

### Recording files not appearing

- Check `pulse.recording.output-dir` in `application.yml`
- The folder is created automatically — check file system permissions on Linux
- The relay must be active before recording can start
- Check backend logs for `[REC] Recording started`

---

## REST API Reference

All endpoints are prefixed with `/api`.

| Method | Endpoint | Description |
|---|---|---|
| GET | `/devices` | All registered devices |
| GET | `/devices/{id}` | Single device |
| GET | `/alerts` | All alerts |
| GET | `/alerts/unacked` | Unacknowledged alerts |
| PUT | `/alerts/{id}/ack` | Acknowledge an alert |
| GET | `/metrics/{deviceId}/latest` | Latest telemetry for a device |
| GET | `/metrics/{deviceId}/history` | Telemetry history (params: `from`, `to`, `limit`) |
| GET | `/zones` | All zone events |
| GET | `/zones/{zone}/devices` | Devices currently in a zone |
| GET | `/cameras` | All camera sensor readings |
| GET | `/cameras/{id}/sensor` | Latest sensor reading for a camera |
| GET | `/sensors/latest` | Latest reading per generic sensor device |
| GET | `/sensors/type/{sensorType}/latest` | Latest readings by sensor type |
| GET | `/layout/zones` | Zone definitions |
| POST | `/layout/zones` | Create a zone |
| PUT | `/layout/zones/{id}` | Update a zone |
| DELETE | `/layout/zones/{id}` | Delete a zone |
| GET | `/layout/tunnels` | Tunnel definitions |
| POST | `/layout/tunnels` | Create a tunnel |
| DELETE | `/layout/tunnels/{id}` | Delete a tunnel |
| GET | `/layout/cameras` | Camera definitions |
| POST | `/layout/cameras` | Create a camera definition |
| PUT | `/layout/cameras/{id}` | Update a camera definition |
| DELETE | `/layout/cameras/{id}` | Delete a camera definition |
| GET | `/thresholds` | All alert thresholds |
| POST | `/thresholds` | Create a threshold |
| PUT | `/thresholds/{id}` | Update a threshold |
| DELETE | `/thresholds/{id}` | Delete a threshold |
| POST | `/rtsp/start` | Start camera relay (params: `cameraId`, `udpPort`) |
| POST | `/rtsp/stop` | Stop camera relay (param: `cameraId`) |
| GET | `/rtsp/active` | Active relays |
| POST | `/rtsp/record/start` | Start recording (param: `cameraId`) |
| POST | `/rtsp/record/stop` | Stop recording (param: `cameraId`) |
| GET | `/rtsp/record/active` | Active recordings |

---

*PULSE is developed by Sarvaksh Communications Technologies for deployment in real mining operations. For support, contact the Sarvaksh engineering team.*
