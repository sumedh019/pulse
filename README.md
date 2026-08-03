# PULSE — Personnel Safety Monitoring System

**Developed by:** Sarvaksh Communications Technologies  
**Purpose:** Real-time monitoring of mining personnel safety via wearable sensors and IP cameras  
**Stack:** Java 21 + Spring Boot · MongoDB · React 18 · MQTT · WebRTC

Download the following prerequisites: (Use this script to install all dependencies = ./install.sh)
- Java 21 : https://adoptium.net/
- Maven 3.8 : https://maven.apache.org/download.cgi
- Node.js 18 : https://nodejs.org/
- MongoDB 6.0 : https://www.mongodb.com/try/download/community
- MQTT broker (Mosquitto) : https://mosquitto.org/
- MediaMTX : https://github.com/bluenviron/mediamtx/releases
- ffmpeg : https://ffmpeg.org/download.html

## Automation Scripts

The project includes shell scripts to simplify installation, startup, monitoring, and shutdown of the complete SARVAKSH Personnel Monitoring System.

| Script | Description |
|--------|-------------|
| `install.sh` | Verifies required dependencies, builds the Spring Boot backend, and installs frontend packages. Run once after cloning the repository. |
| `start.sh` | Starts MongoDB, Mosquitto, MediaMTX, the Spring Boot backend, and the React frontend. Creates log and PID files, waits for the services to become available, and automatically opens the dashboard in the default web browser. |
| `stop.sh` | Stops all application components and removes generated PID files. |
| `restart.sh` | Restarts the complete application by executing `stop.sh` followed by `start.sh`. |
| `status.sh` | Displays the status of all services and verifies that the required ports are active. |

### Usage

```bash
./install.sh     # First-time setup
./start.sh       # Start the complete application
./status.sh      # Check application status
./restart.sh     # Restart all services
./stop.sh        # Stop the application
```

### Ubuntu Service (Optional)

A `pulse.service` systemd service is provided for Ubuntu systems. It enables the complete application stack to be managed as a background service and optionally started automatically during system boot.

```bash
sudo systemctl start pulse
sudo systemctl stop pulse
sudo systemctl restart pulse
sudo systemctl status pulse
sudo systemctl enable pulse
```

The service starts:
- MongoDB
- Mosquitto MQTT Broker
- MediaMTX
- Spring Boot Backend
- React Frontend

<!-- `ffmpeg` must be on the system PATH — verify with `ffmpeg -version`. -->

Installation of the project:
1. Clone the repository:
   ```bash
   git clone https://github.com/sumedh019/pulse.git
   cd pulse
   ```
2. Install dependencies: install.sh will verify and download the required files.
   ```bash
   ./install.sh
   ```
3. Configure MediaMTX
    - Your folder should look like this:
   ```
   MediaMTX/
    │
    ├── mediamtx
    ├── mediamtx.yml
    └── ...
    ```
    <!-- - The default `mediamtx.yml` works as-is. RTSP runs on port 8554, WebRTC WHEP on port 8889. -->

4. Running the application:
   1: To start the applications in one go:(In terminal 1)
    ```bash
    ./start.sh
    ```
   2: Subscribe to All MQTT Topics and view incoming messages in real time on terminal:(In terminal 2)
    ```bash
    mosquitto_sub -h localhost -t "#" -v
    ```
   3: To Stop the applications: (In terminal 1)
    ```bash
    ./stop.sh
    ```
   4: To restart application:
    ```bash
   ./restart.sh
    ```
   5: To check the status of the application
    ```bash
    ./status.sh
    ```
   frontend will be available at:
   http://localhost:3001

5. Configuration:
    - Update `application.yml` to configure MongoDB, MQTT broker, and MediaMTX settings as per your environment.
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
        - "wearables/#"
        # add topics as needed, one per line, e.g.:
        # - "mine/gas/#"

    pulse:
      data:
        retention-days: 30          # Alerts older than this are auto-deleted(can be changed as per the requirement)
      cors:
        allowed-origins: http://localhost:3001
      mediamtx:
        rtsp-url: rtsp://localhost:8554
      recording:
        output-dir: recordings      # Relative to working directory, or use absolute path
    ```
    - Adding or removing MQTT topics requires only editing the `mqtt.topics` list — no code changes. At least one topic must be configured. Avoid overlapping wildcard patterns (e.g. `mine/#` together with `mine/gas/#`) — messages may be delivered twice.

   Production overrides (application-prod.yml)
    ```yaml
    pulse:
      data:
        retention-days: 90
      cors:
        allowed-origins: https://your-domain.com
      recording:
        output-dir: /var/pulse/recordings
    ```
   activate with: `java -jar pulse-0.0.1-SNAPSHOT.jar --spring.profiles.active=prod`

6. Camera Setup:
    - IP Camera
      └─► encodes H.264 as MPEG-TS
      └─► pushes over UDP to server port (e.g. 6767)
      └─► ffmpeg (spawned by PULSE backend)
      └─► RTSP publish to MediaMTX at rtsp://localhost:8554/{cameraId}
      └─► WebRTC WHEP served to browser at http://localhost:8889/{cameraId}/whep

    - Adding a new camera:
        1. Go to Mine Map → Edit Layout
        2. Click Add Camera and enter: the camera ID (e.g. `cam_zone_a`), the zone it belongs to, and the UDP port the camera pushes to (e.g. 6767). Save the layout.
        3. Go to the Cameras page, select the camera, click Start Relay.

    - Multiple cameras: each camera needs its own unique UDP port (e.g. Zone A = 6767, Zone B = 6768, ...). Repeat the steps above per camera — relays run independently.

    <!-- - Start order (important — the relay must be listening before the camera pushes):
        1. Start MediaMTX.
        2. Start PULSE backend.
        3. Click Start Relay on the Cameras page.
        4. Start the camera (push to the UDP port). -->

    - Recording:
        1. With the relay active, click Record on the Cameras page (the button is only visible while the relay is running).
        2. Click Stop Recording to finalize the file. It is saved in the configured `pulse.recording.output-dir` as `{cameraId}_{yyyyMMdd_HHmmss}.mp4`.

   - Testing without a real camera (synthetic stream):
```bash
     ffmpeg -re -f lavfi -i "testsrc2=size=1280x720:rate=25" -c:v libx264 -preset ultrafast -tune zerolatency -pix_fmt yuv420p -an -f mpegts "udp://127.0.0.1:6767?pkt_size=1316"
```
     Start the relay first, then run this command with the camera's UDP port. A moving test pattern should appear on the Cameras page within a few seconds.

- Troubleshooting:
    - Stream not loading: confirm the start order above was followed, MediaMTX is running, and the backend log shows `[UDP] ffmpeg started`.
    - Relay fails to start with a bind error (-10048 on Windows): an orphaned ffmpeg process is still holding the UDP port. Find and kill it:
```powershell
       netstat -ano -p UDP | findstr :6767
       taskkill /PID <pid> /F
```
     - Recording file missing or unplayable: the relay must be active before recording starts; always use Stop Recording rather than killing the backend.

7. MQTT Payload Reference
    - PULSE subscribes to the topics configured under `mqtt.topics`. Message type is auto-detected by field presence, in this order: `sensor_type` → generic sensor, `camera_id` → camera sensor, `peer_count` → network metric, `router_mac` → zone event, `heart_rate` → telemetry. The topic a message arrives on does not affect routing.

    - Telemetry (wearable vitals)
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
    - Mesh / peer discovery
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
    - Zone / router event (drives miner positions on the Mine Map)
       ```json
       {
          "device_id": "wearable_002",
          "place": "A",
          "router_mac": "3C:64:CF:A6:5B:B9",
          "rssi": -31,
          "status": "connected"
       }
       ```
      The `place` value must exactly match a zone name defined in the mine layout.
    - Camera environmental sensor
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
    - Generic sensor (any new sensor type — no code changes needed)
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

