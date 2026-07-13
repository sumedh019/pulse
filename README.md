# PULSE — Personnel Safety Monitoring System

**Developed by:** Sarvaksh Communications Technologies  
**Purpose:** Real-time monitoring of mining personnel safety via wearable sensors and IP cameras  
**Stack:** Java + Spring Boot  · MongoDB · React 18 · MQTT · WebRTC

Download the following prerequisites:
- Java 17 or 21 : https://adoptium.net/
- Maven 3.8 : https://maven.apache.org/download.cgi
- Node.js 18 : https://nodejs.org/
- MongoDB 6.0 : https://www.mongodb.com/try/download/community
- MQTT broker (Mosquitto) : https://mosquitto.org/
- MediaMTX : https://github.com/aler9/mediamtx
- ffmpeg : https://ffmpeg.org/download.html

Installation of the project:
1. Clone the repository:
   ```bash
   git clone https://github.com/sarvaksh/pulse.git
   cd pulse
   ```
2. Install frontend dependencies:
   ```bash
   cd frontend
   npm install
   cd ..
   ```
3. Configure MediaMTX
   - Download and install MediaMTX from the link above.
   - Your folder should look like this:
   ```
   MediaMTX/
    │
    ├── mediamtx.exe
    ├── mediamtx.yml
    └── ...
    ```

4. Running the application:
    Terminal 1: MongoDB
    ```bash
    # Linux(Unbuntu)
    mongod --dbpath /var/data/mongodb

    # Windows
    mongod --dbpath C:\data\db
    ```
    Terminal 2: MQTT Broker(Mosquitto)
    ```bash
    # Linux(Ubuntu)
    mosquitto

    # Windows
    mosquitto -v
    ```
    Terminal 3: MediaMTX
    ```bash
    # Linux(Unbuntu)
    ./mediamtx

    # Windows
    mediamtx.exe
    ```
    Terminal 4: Backend
    ```bash
    cd pulse
    mvn spring-boot:run
    ```
    Terminal 5: Frontend
    ```bash
    cd pulse/frontend
    npm run dev
    ```
   frontend will be available at:
   http://localhost:3000

5. Configuration:
   - Update the `application.yml` file in the backend to configure MongoDB, MQTT broker, and MediaMTX settings as per your environment.
    ```bash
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
   Production overrides (application-prod.yml)
    ```bash
       pulse:
       data:
       retention-days: 90
       cors:
       allowed-origins: https://your-domain.com
       recording:
       output-dir: /var/pulse/recordings
    ```
   activate with: java -jar pulse-.jar --spring.profiles.active=prod
   
6. Camera Setup:
   - IP Camera
     └─► encodes H.264 as MPEG-TS
     └─► pushes over UDP to server port (e.g. 6767)
     └─► ffmpeg (spawned by PULSE backend)
     └─► RTSP publish to MediaMTX at rtsp://localhost:8554/{cameraId}
     └─► WebRTC WHEP served to browser at http://localhost:8889/{cameraId}/whep

7. MQTT Payload Reference
    -PULSE subscribes to topic wearables/#. Message type is auto-detected by field presence.
    - Wearable Sensor Data
      ```json
      {
         "deviceId": "wearable-001",
         "timestamp": 1690000000,
         "heartRate": 75,
         "temperature": 36.5,
         "location": {
            "latitude": 12.345678,
            "longitude": 98.765432
         },
         "alert": false
      }
      ```
    - Alert Message
      ```json
      {
         "deviceId": "wearable-001",
         "timestamp": 1690000000,
         "alertType": "fall_detected",
         "message": "Fall detected for device wearable-001"
      }
      ```
      