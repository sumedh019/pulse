import { useState, useEffect, useRef } from 'react'
import useCameraStore from '../store/cameraStore'
import useLayoutStore from '../store/layoutStore'
import {
    startRtspRelay, stopRtspRelay, getActiveRelays,
    startRecording, stopRecording, getActiveRecordings,
} from '../services/api'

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
                            <span style={{ ...sensorStyles.value, color: warn ? '#f97316' : '#00d4aa' }}>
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

const WHEP_RETRY_MS = 3000

// WHEP player with a retry loop:
//  - if the stream doesn't exist yet in MediaMTX (relay/adapter started after
//    page load), the WHEP POST fails → tear down and retry every 3s
//  - if the connection drops mid-view (adapter killed, network blip),
//    onconnectionstatechange fires → same teardown + retry path
//  - cleanup on unmount / camera switch / relay stop
function VideoPlayer({ camera, isActive }) {
    const videoRef = useRef(null)

    useEffect(() => {
        if (!isActive) return

        let pc = null
        let retryTimer = null
        let stopped = false
        const whepUrl = `http://localhost:8889/${camera.id}/whep`

        function teardown() {
            if (retryTimer) { clearTimeout(retryTimer); retryTimer = null }
            if (pc) {
                try { pc.close() } catch { /* already closed */ }
                pc = null
            }
            if (videoRef.current) videoRef.current.srcObject = null
        }

        function scheduleRetry(reason) {
            if (stopped) return
            console.warn(`[WHEP] ${camera.id}: ${reason} — retrying in ${WHEP_RETRY_MS / 1000}s`)
            teardown()
            retryTimer = setTimeout(connect, WHEP_RETRY_MS)
        }

        async function connect() {
            if (stopped) return
            pc = new RTCPeerConnection()
            pc.addTransceiver('video', { direction: 'recvonly' })
            pc.ontrack = (e) => {
                if (videoRef.current) videoRef.current.srcObject = e.streams[0]
            }
            pc.onconnectionstatechange = () => {
                if (stopped || !pc) return
                if (pc.connectionState === 'failed' || pc.connectionState === 'disconnected') {
                    scheduleRetry(`connection ${pc.connectionState}`)
                }
            }
            try {
                const offer = await pc.createOffer()
                await pc.setLocalDescription(offer)
                const res = await fetch(whepUrl, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/sdp' },
                    body: pc.localDescription.sdp,
                })
                if (!res.ok) throw new Error(`WHEP responded ${res.status}`)
                const sdp = await res.text()
                if (stopped) return
                await pc.setRemoteDescription({ type: 'answer', sdp })
            } catch (err) {
                scheduleRetry(err.message)
            }
        }

        connect()
        return () => {
            stopped = true
            teardown()
        }
    }, [camera.id, isActive])

    return (
        <div style={videoStyles.wrapper}>
            {isActive ? (
                <video
                    key={camera.id}
                    ref={videoRef}
                    autoPlay
                    muted
                    playsInline
                    style={{ width: '100%', height: '100%', objectFit: 'contain', background: '#000' }}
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

    const [selectedId,      setSelectedId]      = useState(initialCameraId ?? null)
    const [activeRelays,    setActiveRelays]    = useState({})
    const [activeRecordings, setActiveRecordings] = useState({}) // cameraId -> outputPath
    const [loading,         setLoading]         = useState(false)
    const [recLoading,      setRecLoading]      = useState(false)
    const [recMessage,      setRecMessage]      = useState(null) // { text, isError }

    useEffect(() => {
        fetchLayout()
        fetchCameraSensors()
        loadActiveRelays()
        loadActiveRecordings()
    }, [])

    useEffect(() => {
        if (!selectedId && cameras.length > 0) setSelectedId(cameras[0].id)
    }, [cameras])

    // Auto-clear status message after 5 s
    useEffect(() => {
        if (!recMessage) return
        const t = setTimeout(() => setRecMessage(null), 5000)
        return () => clearTimeout(t)
    }, [recMessage])

    async function loadActiveRelays() {
        try {
            const { data } = await getActiveRelays()
            setActiveRelays(data)
        } catch (e) {
            console.error('Failed to fetch active relays:', e)
        }
    }

    async function loadActiveRecordings() {
        try {
            const { data } = await getActiveRecordings()
            setActiveRecordings(data)
        } catch (e) {
            console.error('Failed to fetch active recordings:', e)
        }
    }

    async function handleToggleRelay(camera) {
        setLoading(true)
        try {
            if (activeRelays[camera.id]) {
                await stopRtspRelay(camera.id)
                setActiveRelays((prev) => { const next = { ...prev }; delete next[camera.id]; return next })
                // Recording stops server-side automatically — sync local state
                setActiveRecordings((prev) => { const next = { ...prev }; delete next[camera.id]; return next })
            } else {
                await startRtspRelay(camera.id, camera.udpPort)
                setActiveRelays((prev) => ({ ...prev, [camera.id]: camera.udpPort }))
            }
        } catch (e) {
            console.error('Relay toggle failed:', e)
        }
        setLoading(false)
    }

    async function handleToggleRecording(camera) {
        setRecLoading(true)
        try {
            if (activeRecordings[camera.id]) {
                const { data } = await stopRecording(camera.id)
                setActiveRecordings((prev) => { const next = { ...prev }; delete next[camera.id]; return next })
                setRecMessage({ text: `Saved: ${data.replace('Recording saved: ', '')}`, isError: false })
            } else {
                const { data } = await startRecording(camera.id)
                if (data.startsWith('Cannot')) {
                    setRecMessage({ text: data, isError: true })
                } else {
                    const path = data.replace('Recording started: ', '')
                    setActiveRecordings((prev) => ({ ...prev, [camera.id]: path }))
                    setRecMessage({ text: `Recording to: ${path}`, isError: false })
                }
            }
        } catch (e) {
            setRecMessage({ text: 'Recording action failed.', isError: true })
            console.error('Recording toggle failed:', e)
        }
        setRecLoading(false)
    }

    if (cameras.length === 0) {
        return (
            <div style={{ ...styles.wrapper, padding: '48px', textAlign: 'center' }}>
                <span style={{ color: '#334155', fontSize: '13px' }}>
                    No cameras defined — add cameras via Edit Layout on the Mine Map page.
                </span>
            </div>
        )
    }

    const selectedCamera = cameras.find((c) => c.id === selectedId) ?? cameras[0]
    const isActive    = !!activeRelays[selectedCamera.id]
    const isRecording = !!activeRecordings[selectedCamera.id]

    return (
        <div style={styles.wrapper}>
            {/* Camera selector strip */}
            <div style={styles.strip}>
                {cameras.map((cam) => {
                    const active     = !!activeRelays[cam.id]
                    const recording  = !!activeRecordings[cam.id]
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
                                width: '6px', height: '6px', borderRadius: '50%',
                                background: active ? '#00d4aa' : '#1a2035',
                                boxShadow: active ? '0 0 6px #00d4aa' : 'none',
                                flexShrink: 0,
                            }} />
                            <span>{cam.id}</span>
                            <span style={styles.stripZone}>Zone {cam.zoneId}</span>
                            {recording && (
                                <span style={styles.recDot} title="Recording">●</span>
                            )}
                        </button>
                    )
                })}
            </div>

            {/* Status message bar */}
            {recMessage && (
                <div style={{
                    ...styles.statusBar,
                    background: recMessage.isError ? '#ef444412' : '#00d4aa0e',
                    borderBottom: `1px solid ${recMessage.isError ? '#ef444430' : '#00d4aa22'}`,
                    color: recMessage.isError ? '#ef4444' : '#00d4aa',
                }}>
                    <span style={{ fontSize: '11px', fontFamily: 'monospace' }}>{recMessage.text}</span>
                    <button style={styles.statusClose} onClick={() => setRecMessage(null)}>✕</button>
                </div>
            )}

            {/* Main view */}
            <div style={styles.main}>
                <div style={styles.videoCol}>
                    <div style={styles.videoHeader}>
                        <div style={styles.videoHeaderLeft}>
                            <span style={styles.camTitle}>{selectedCamera.id}</span>
                            <span style={styles.camZone}>Zone {selectedCamera.zoneId} · UDP :{selectedCamera.udpPort}</span>
                        </div>
                        <div style={styles.videoHeaderActions}>
                            {/* Record button — only shown when relay is active */}
                            {isActive && (
                                <button
                                    style={{
                                        ...styles.recBtn,
                                        ...(isRecording ? styles.recBtnStop : styles.recBtnStart),
                                    }}
                                    onClick={() => handleToggleRecording(selectedCamera)}
                                    disabled={recLoading}
                                >
                                    {isRecording
                                        ? <><span style={styles.recIndicator}>●</span> Stop Recording</>
                                        : '⏺  Record'
                                    }
                                </button>
                            )}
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
                    </div>
                    <VideoPlayer camera={selectedCamera} isActive={isActive} />
                </div>

                <div style={styles.sensorCol}>
                    <SensorBox cameraId={selectedCamera.id} />
                </div>
            </div>
        </div>
    )
}

const styles = {
    wrapper: {
        background: '#FFFFFF',
        border: '1px solid #E2E8F0',
        borderRadius: '16px',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        boxShadow: '0 1px 3px rgba(15,23,42,0.08)',
    },

    strip: {
        display: 'flex',
        overflowX: 'auto',
        background: '#F8FAFC',
        borderBottom: '1px solid #E2E8F0',
    },

    stripBtn: {
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        padding: '14px 18px',
        background: 'transparent',
        border: 'none',
        borderRight: '1px solid #E2E8F0',
        color: '#64748B',
        fontSize: '13px',
        cursor: 'pointer',
        whiteSpace: 'nowrap',
        transition: '.2s',
    },

    stripBtnActive: {
        background: '#FFFFFF',
        color: '#111827',
        borderBottom: '3px solid #2563EB',
        fontWeight: 600,
    },

    stripZone: {
        fontSize: '12px',
        color: '#94A3B8',
    },

    recDot: {
        fontSize: '9px',
        color: '#DC2626',
        lineHeight: 1,
    },

    statusBar: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '10px 18px',
        background: '#F8FAFC',
        borderBottom: '1px solid #E2E8F0',
    },

    statusClose: {
        background: 'none',
        border: 'none',
        cursor: 'pointer',
        color: 'inherit',
        fontSize: '12px',
    },

    main: {
        display: 'flex',
        gap: '18px',
        padding: '18px',
        background: '#F3F6FA',
        minHeight: '520px',
    },

    videoCol: {
        flex: 2.4,
        background: '#FFFFFF',
        border: '1px solid #E2E8F0',
        borderRadius: '14px',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        boxShadow: '0 1px 3px rgba(15,23,42,0.08)',
    },

    videoHeader: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '18px 20px',
        borderBottom: '1px solid #E2E8F0',
        background: '#FFFFFF',
    },

    videoHeaderLeft: {
        display: 'flex',
        flexDirection: 'column',
        gap: '4px',
    },

    videoHeaderActions: {
        display: 'flex',
        gap: '10px',
        alignItems: 'center',
    },

    camTitle: {
        fontSize: '18px',
        fontWeight: 700,
        color: '#111827',
        fontFamily: 'monospace',
    },

    camZone: {
        fontSize: '13px',
        color: '#64748B',
        fontFamily: 'monospace',
    },

    relayBtn: {
        border: '1px solid',
        borderRadius: '10px',
        padding: '10px 18px',
        cursor: 'pointer',
        fontWeight: 600,
        fontSize: '13px',
    },

    relayBtnStart: {
        background: '#DBEAFE',
        borderColor: '#93C5FD',
        color: '#2563EB',
    },

    relayBtnStop: {
        background: '#FEE2E2',
        borderColor: '#FCA5A5',
        color: '#DC2626',
    },

    recBtn: {
        border: '1px solid',
        borderRadius: '10px',
        padding: '10px 18px',
        cursor: 'pointer',
        display: 'flex',
        alignItems: 'center',
        gap: '6px',
        fontWeight: 600,
        fontSize: '13px',
    },

    recBtnStart: {
        background: '#FEF3C7',
        borderColor: '#FCD34D',
        color: '#D97706',
    },

    recBtnStop: {
        background: '#FEE2E2',
        borderColor: '#FCA5A5',
        color: '#DC2626',
    },

    recIndicator: {
        fontSize: '10px',
    },

    sensorCol: {
        flex: 1,
        background: '#FFFFFF',
        border: '1px solid #E2E8F0',
        borderRadius: '14px',
        overflow: 'hidden',
        boxShadow: '0 1px 3px rgba(15,23,42,0.08)',
    },
}

const videoStyles = {
    wrapper: {
        flex: 1,
        background: '#111827',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '420px',
    },

    offline: {
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '8px',
    },

    offlineIcon: {
        fontSize: '42px',
        color: '#475569',
    },

    offlineLabel: {
        fontSize: '16px',
        fontWeight: 600,
        color: '#CBD5E1',
    },

    offlineHint: {
        fontSize: '13px',
        color: '#94A3B8',
        fontFamily: 'monospace',
    },
}

const sensorStyles = {
    box: {
        padding: '20px',
        display: 'flex',
        flexDirection: 'column',
        gap: '16px',
        flex: 1,
        background: '#FFFFFF',
    },

    header: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
    },

    title: {
        fontSize: '11px',
        fontWeight: 700,
        color: '#64748B',
        letterSpacing: '.12em',
        textTransform: 'uppercase',
    },

    zone: {
        fontSize: '12px',
        color: '#94A3B8',
        fontFamily: 'monospace',
    },

    grid: {
        display: 'flex',
        flexDirection: 'column',
        gap: '10px',
    },

    reading: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '14px 16px',
        background: '#F8FAFC',
        border: '1px solid #E2E8F0',
        borderRadius: '10px',
    },

    label: {
        fontSize: '13px',
        color: '#475569',
        fontWeight: 500,
        textTransform: 'capitalize',
    },

    value: {
        fontSize: '15px',
        fontWeight: 700,
        fontFamily: 'monospace',
    },

    ts: {
        textAlign: 'right',
        fontSize: '11px',
        color: '#94A3B8',
        fontFamily: 'monospace',
    },

    empty: {
        textAlign: 'center',
        padding: '50px 0',
        color: '#94A3B8',
        fontSize: '14px',
    },
}