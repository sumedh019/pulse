import { useState, useEffect } from 'react'
import useCameraStore from '../store/cameraStore'
import useLayoutStore from '../store/layoutStore'
import { startRtspRelay, stopRtspRelay, getActiveRelays } from '../services/api'

const UNIT_HINTS = {
    temperature: '°C',
    humidity:    '%',
    co_level:    'ppm',
    ch4_level:   '%',
    pm2_5:       'µg/m³',
    pm10:        'µg/m³',
    visibility:  'm',
    pressure:    'hPa',
    noise:       'dB',
    lux:         'lx',
}

const WARN_ABOVE = {
    temperature: 40,
    co_level:    50,
    ch4_level:   1,
    pm2_5:       35,
    pm10:        70,
}

function formatValue(key, value) {
    const unit = UNIT_HINTS[key] ?? ''
    return `${value.toFixed(2).replace(/\.?0+$/, '')} ${unit}`.trim()
}

function SensorBox({ cameraId }) {
    const sensor = useCameraStore((s) => s.getLatestForCamera(cameraId))

    const readings = sensor?.readings
        ? Object.entries(sensor.readings).map(([key, value]) => ({
            label: key.replace(/_/g, ' '),
            value: formatValue(key, value),
            warn:  WARN_ABOVE[key] != null && value > WARN_ABOVE[key],
        }))
        : sensor
            ? [
                { label: 'Temperature', value: sensor.temperature != null ? `${sensor.temperature.toFixed(1)} °C` : '—', warn: sensor.temperature > 40 },
                { label: 'Humidity',    value: sensor.humidity     != null ? `${sensor.humidity.toFixed(1)} %`    : '—', warn: false },
                { label: 'CO',          value: sensor.coLevel      != null ? `${sensor.coLevel.toFixed(2)} ppm`   : '—', warn: sensor.coLevel > 50 },
                { label: 'CH₄',         value: sensor.ch4Level     != null ? `${sensor.ch4Level.toFixed(2)} %`    : '—', warn: sensor.ch4Level > 1 },
            ]
            : []

    return (
        <div style={sensorStyles.box}>
            <div style={sensorStyles.header}>
                <span style={sensorStyles.title}>ENV SENSORS</span>
                <span style={sensorStyles.zone}>{sensor?.zone ?? '—'}</span>
            </div>

            {readings.length === 0 ? (
                <div style={sensorStyles.empty}>No sensor data</div>
            ) : (
                <div style={sensorStyles.grid}>
                    {readings.map(({ label, value, warn }) => (
                        <div key={label} style={sensorStyles.reading}>
                            <span style={sensorStyles.label}>{label}</span>
                            <span style={{ ...sensorStyles.value, color: warn ? '#D97706' : '#10B981' }}>
                                {value}
                            </span>
                        </div>
                    ))}
                </div>
            )}

            {sensor?.timestamp && (
                <div style={sensorStyles.ts}>
                    {new Date(sensor.timestamp).toLocaleTimeString()}
                </div>
            )}
        </div>
    )
}

function VideoPlayer({ camera, isActive }) {
    const whepUrl = `http://localhost:8889/${camera.id}/whep`

    return (
        <div style={videoStyles.wrapper}>
            {isActive ? (
                <video
                    key={camera.id}
                    autoPlay
                    muted
                    playsInline
                    style={{ width: '100%', height: '100%', objectFit: 'contain', background: '#000' }}
                    ref={(el) => {
                        if (!el) return
                        if (el._whepCameraId === camera.id) return
                        el._whepCameraId = camera.id
                        const pc = new RTCPeerConnection()
                        pc.addTransceiver('video', { direction: 'recvonly' })
                        pc.createOffer()
                            .then(offer => pc.setLocalDescription(offer))
                            .then(() => fetch(whepUrl, {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/sdp' },
                                body: pc.localDescription.sdp,
                            }))
                            .then(r => r.text())
                            .then(sdp => pc.setRemoteDescription({ type: 'answer', sdp }))
                            .catch(err => console.error('[WHEP] error:', err))
                        pc.ontrack = (e) => { el.srcObject = e.streams[0] }
                        el._pc = pc
                    }}
                />
            ) : (
                <div style={videoStyles.offline}>
                    <div style={videoStyles.offlineIcon}>⬡</div>
                    <span style={videoStyles.offlineLabel}>Stream Offline</span>
                    <span style={videoStyles.offlineHint}>UDP :{camera.udpPort}</span>
                    <span style={videoStyles.offlineHint}>Start relay to activate</span>
                </div>
            )}
        </div>
    )
}

export default function CameraView({ initialCameraId }) {
    const cameras            = useLayoutStore((s) => s.cameras)
    const fetchLayout        = useLayoutStore((s) => s.fetchLayout)
    const fetchCameraSensors = useCameraStore((s) => s.fetchCameraSensors)

    const [selectedId,   setSelectedId]   = useState(initialCameraId ?? null)
    const [activeRelays, setActiveRelays] = useState({})
    const [loading,      setLoading]      = useState(false)

    useEffect(() => {
        fetchLayout()
        fetchCameraSensors()
        loadActiveRelays()
    }, [])

    useEffect(() => {
        if (!selectedId && cameras.length > 0) setSelectedId(cameras[0].id)
    }, [cameras])

    async function loadActiveRelays() {
        try {
            const { data } = await getActiveRelays()
            setActiveRelays(data)
        } catch (e) {
            console.error('Failed to fetch active relays:', e)
        }
    }

    async function handleToggleRelay(camera) {
        setLoading(true)
        try {
            if (activeRelays[camera.id]) {
                await stopRtspRelay(camera.id)
                setActiveRelays((prev) => { const next = { ...prev }; delete next[camera.id]; return next })
            } else {
                await startRtspRelay(camera.id, camera.udpPort)
                setActiveRelays((prev) => ({ ...prev, [camera.id]: camera.udpPort }))
            }
        } catch (e) {
            console.error('Relay toggle failed:', e)
        }
        setLoading(false)
    }

    if (cameras.length === 0) {
        return (
            <div style={{ ...styles.wrapper, padding: '48px', textAlign: 'center' }}>
                <span style={{ color: '#6B7280', fontSize: '13px' }}>
                    No cameras defined — add cameras via Edit Layout on the Mine Map page.
                </span>
            </div>
        )
    }

    const selectedCamera = cameras.find((c) => c.id === selectedId) ?? cameras[0]
    const isActive = !!activeRelays[selectedCamera.id]

    return (
        <div style={styles.wrapper}>
            {/* Camera selector strip */}
            <div style={styles.strip}>
                {cameras.map((cam) => {
                    const active     = !!activeRelays[cam.id]
                    const isSelected = cam.id === selectedCamera.id
                    return (
                        <button
                            key={cam.id}
                            style={{
                                ...styles.stripBtn,
                                ...(isSelected ? styles.stripBtnActive : {}),
                            }}
                            onClick={() => setSelectedId(cam.id)}
                        >
                            <span style={{
                                width: '6px',
                                height: '6px',
                                borderRadius: '50%',
                                background: active ? '#10B981' : '#D1D5DB',
                                boxShadow: active ? '0 0 6px #10B98166' : 'none',
                                flexShrink: 0,
}} />
                            <span>{cam.id}</span>
                            <span style={styles.stripZone}>Zone {cam.zoneId}</span>
                        </button>
                    )
                })}
            </div>

            {/* Main view */}
            <div style={styles.main}>
                <div style={styles.videoCol}>
                    <div style={styles.videoHeader}>
                        <div style={styles.videoHeaderLeft}>
                            <span style={styles.camTitle}>{selectedCamera.id}</span>
                            <span style={styles.camZone}>Zone {selectedCamera.zoneId} · UDP :{selectedCamera.udpPort}</span>
                        </div>
                        <button
                            style={{
                                ...styles.relayBtn,
                                ...(isActive ? styles.relayBtnStop : styles.relayBtnStart),
                            }}
                            onClick={() => handleToggleRelay(selectedCamera)}
                            disabled={loading}
                        >
                            {isActive ? '■  Stop Relay' : '▶  Start Relay'}
                        </button>
                    </div>
                    <VideoPlayer camera={selectedCamera} isActive={isActive} />
                </div>

                <div style={styles.sensorCol}>
                    <SensorBox cameraId={selectedCamera.deviceId} />
                </div>
            </div>
        </div>
    )
}

const styles = {
    wrapper: {
    background: '#FFFFFF',
    border: '1px solid #E5E7EB',
    borderRadius: '10px',
    overflow: 'hidden',
    display: 'flex',
    flexDirection: 'column',
},
    strip: {
    display: 'flex',
    borderBottom: '1px solid #E5E7EB',
    background: '#F9FAFB',
    overflowX: 'auto',
},
    stripBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '7px',
    padding: '10px 16px',
    background: 'none',
    border: 'none',
    borderRight: '1px solid #E5E7EB',
    color: '#6B7280',
    fontSize: '12px',
    cursor: 'pointer',
    whiteSpace: 'nowrap',
    transition: 'background 0.15s, color 0.15s',
},
    stripZone: { fontSize: '11px', color: '#334155' },
   main: {
    display: 'flex',
    gap: '1px',
    background: '#E5E7EB',
    minHeight: '340px',
},
    videoCol: {
    flex: 2,
    display: 'flex',
    flexDirection: 'column',
    background: '#FFFFFF',
},
    videoHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '12px 16px',
    borderBottom: '1px solid #E5E7EB',
},
    videoHeaderLeft: {
        display: 'flex',
        flexDirection: 'column',
        gap: '2px',
    },
    camTitle: {
    fontSize: '14px',
    fontWeight: 700,
    color: '#111827',
    fontFamily: 'monospace',
},
    camZone: {
    fontSize: '11px',
    color: '#6B7280',
    fontFamily: 'monospace',
},
    relayBtn: {
        border: '1px solid',
        borderRadius: '8px',
        fontSize: '12px',
        fontWeight: 600,
        padding: '7px 16px',
        cursor: 'pointer',
        letterSpacing: '0.03em',
        transition: 'opacity 0.15s',
    },
    relayBtnStart: {
    background: '#DBEAFE',
    borderColor: '#60A5FA',
    color: '#2563EB',
},
    relayBtnStop: {
    background: '#FEE2E2',
    borderColor: '#FCA5A5',
    color: '#DC2626',
},
    sensorCol: {
    flex: 1,
    background: '#FFFFFF',
    display: 'flex',
    flexDirection: 'column',
},
}

const videoStyles = {
    wrapper: {
    flex: 1,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '280px',
    background: '#F3F4F6',
},
    offline: {
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '6px',
    },
    offlineIcon: {
    fontSize: '36px',
    color: '#9CA3AF',
    marginBottom: '4px',
},
    offlineLabel: {
    fontSize: '13px',
    fontWeight: 500,
    color: '#6B7280',
},
    offlineHint: {
    fontSize: '11px',
    color: '#9CA3AF',
    fontFamily: 'monospace',
},
}

const sensorStyles = {
    box:    { padding: '18px', display: 'flex', flexDirection: 'column', gap: '14px', flex: 1 },
    header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
    title: {
    fontSize: '10px',
    fontWeight: 600,
    color: '#6B7280',
    letterSpacing: '0.1em',
    textTransform: 'uppercase',
},
    zone: {
    fontSize: '10px',
    color: '#6B7280',
    fontFamily: 'monospace',
},
    grid:   { display: 'flex', flexDirection: 'column', gap: '8px' },
    reading: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '10px 12px',
    background: '#F9FAFB',
    borderRadius: '8px',
    border: '1px solid #E5E7EB',
},
    label: {
    fontSize: '12px',
    fontWeight: 500,
    color: '#6B7280',
},
    value: { fontSize: '14px', fontWeight: 700, fontFamily: 'monospace' },
    ts: {
    fontSize: '10px',
    color: '#6B7280',
    fontFamily: 'monospace',
    textAlign: 'right',
},
    empty: {
    fontSize: '12px',
    color: '#6B7280',
    textAlign: 'center',
    padding: '24px 0',
},
}