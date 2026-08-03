import axios from 'axios'

const api = axios.create({
    baseURL: '/api',
    timeout: 10000,
    headers: { 'Content-Type': 'application/json' }
})

// ── Devices ──────────────────────────────────────────────
export const getAllDevices  = ()    => api.get('/devices')
export const getDeviceById = (id)  => api.get(`/devices/${id}`)

// ── Alerts ───────────────────────────────────────────────
export const getAllAlerts      = ()    => api.get('/alerts')
export const getUnackedAlerts  = ()    => api.get('/alerts/unacked')
export const acknowledgeAlert  = (id)  => api.put(`/alerts/${id}/ack`)

// ── Metrics (telemetry) ───────────────────────────────────
export const getLatestTelemetry  = (deviceId)                    => api.get(`/metrics/${deviceId}/latest`)
export const getLatestNetwork    = (deviceId)                    => api.get(`/metrics/${deviceId}/network/latest`)
export const getTelemetryHistory = (deviceId, from, to, limit = 500) =>
    api.get(`/metrics/${deviceId}/history`, { params: { from, to, limit } })

// ── Zones ─────────────────────────────────────────────────
export const getAllZoneEvents       = ()          => api.get('/zones')
export const getDevicesInZone       = (zone)      => api.get(`/zones/${zone}/devices`)
export const getLatestZoneForDevice = (deviceId)  => api.get(`/zones/${deviceId}/latest`)

// ── Cameras ───────────────────────────────────────────────
export const getAllCameraSensors    = ()    => api.get('/cameras')
export const getLatestCameraSensor  = (id) => api.get(`/cameras/${id}/sensor`)
export const getCameraSensorHistory = (id) => api.get(`/cameras/${id}/history`)

// ── RTSP ──────────────────────────────────────────────────
export const startRtspRelay  = (cameraId, udpPort) =>
    api.post('/rtsp/start', null, { params: { cameraId, udpPort } })
export const stopRtspRelay   = (cameraId) =>
    api.post('/rtsp/stop', null, { params: { cameraId } })
export const getActiveRelays = () => api.get('/rtsp/active')

// ── Recording ─────────────────────────────────────────────
export const startRecording      = (cameraId) =>
    api.post('/rtsp/record/start', null, { params: { cameraId } })
export const stopRecording       = (cameraId) =>
    api.post('/rtsp/record/stop',  null, { params: { cameraId } })
export const getActiveRecordings = ()         => api.get('/rtsp/record/active')

// ── Generic Sensors ───────────────────────────────────────
export const getLatestGenericSensors  = ()           => api.get('/sensors/latest')
export const getGenericSensorByDevice = (deviceId)   => api.get(`/sensors/${deviceId}`)
export const getLatestByDevice        = (deviceId)   => api.get(`/sensors/${deviceId}/latest`)
export const getGenericSensorByType   = (sensorType) => api.get(`/sensors/type/${sensorType}`)
export const getLatestByType          = (sensorType) => api.get(`/sensors/type/${sensorType}/latest`)

// ── Layout ────────────────────────────────────────────────
export const getLayoutZones    = ()         => api.get('/layout/zones')
export const createLayoutZone  = (zone)     => api.post('/layout/zones', zone)
export const updateLayoutZone  = (id, zone) => api.put(`/layout/zones/${id}`, zone)
export const deleteLayoutZone  = (id)       => api.delete(`/layout/zones/${id}`)

export const getLayoutTunnels   = ()           => api.get('/layout/tunnels')
export const createLayoutTunnel = (tunnel)     => api.post('/layout/tunnels', tunnel)
export const deleteLayoutTunnel = (id)         => api.delete(`/layout/tunnels/${id}`)

export const getLayoutCameras   = ()            => api.get('/layout/cameras')
export const createLayoutCamera = (camera)      => api.post('/layout/cameras', camera)
export const updateLayoutCamera = (id, camera)  => api.put(`/layout/cameras/${id}`, camera)
export const deleteLayoutCamera = (id)          => api.delete(`/layout/cameras/${id}`)

// ── Thresholds ────────────────────────────────────────────
export const getAllThresholds    = ()                  => api.get('/thresholds')
export const getThresholdsByType = (sensorType)        => api.get(`/thresholds/${sensorType}`)
export const createThreshold     = (threshold)         => api.post('/thresholds', threshold)
export const updateThreshold     = (id, threshold)     => api.put(`/thresholds/${id}`, threshold)
export const deleteThreshold     = (id)                => api.delete(`/thresholds/${id}`)

export default api