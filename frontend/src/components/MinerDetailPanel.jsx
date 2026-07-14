import { useEffect, useRef, useState, useMemo } from 'react'
import { X, AlertTriangle } from 'lucide-react'
import {
    LineChart, Line, YAxis, ReferenceLine,
    ResponsiveContainer, Tooltip
} from 'recharts'
import useAlertStore from '../store/alertStore'
import { getLatestTelemetry } from '../services/api'

const MAX_POINTS = 30

const CHARTS = [
    {
        key: 'heartRate',
        label: 'Heart Rate',
        unit: 'bpm',
        color: '#ef4444',
        domain: [30, 160],
        thresholds: [
            { value: 40,  color: '#f9731660' },
            { value: 120, color: '#f9731660' },
        ]
    },
    {
        key: 'spo2',
        label: 'SpO₂',
        unit: '%',
        color: '#00d4aa',
        domain: [80, 100],
        thresholds: [
            { value: 90, color: '#f9731660' }
        ]
    },
    {
        key: 'temperature',
        label: 'Temperature',
        unit: '°C',
        color: '#f59e0b',
        domain: [35, 42],
        thresholds: [
            { value: 39.5, color: '#f9731660' }
        ]
    },
    {
        key: 'hrv',
        label: 'HRV',
        unit: 'ms',
        color: '#6366f1',
        domain: [0, 500],
        thresholds: []
    },
]

// Build a chart/info data point from a telemetry object (WS push or REST seed)
function telemetryToPoint(telemetry) {
    return {
        t:               Date.now(),
        heartRate:       telemetry.heartRate,
        spo2:            telemetry.spo2,
        temperature:     telemetry.temperature,
        hrv:             telemetry.hrv,
        zone:            telemetry.place,
        wifiRssi:        telemetry.wifiRssi,
        stress:          telemetry.stress,
        steps:           telemetry.steps,
        nearestWearable: telemetry.nearestWearable,
    }
}

function VitalChart({ chart, data }) {
    const latest = data.length > 0 ? data[data.length - 1][chart.key] : null

    return (
        <div style={styles.chartCard}>
            <div style={styles.chartHeader}>
                <div style={styles.chartMeta}>
                    <span style={{ ...styles.chartLabel, color: chart.color + 'cc' }}>
                        {chart.label}
                    </span>
                    <div style={styles.chartValueRow}>
                        <span style={{ ...styles.chartValue, color: chart.color }}>
                            {latest != null ? latest.toFixed(1) : '--'}
                        </span>
                        <span style={{ ...styles.chartUnit, color: chart.color + '88' }}>
                            {chart.unit}
                        </span>
                    </div>
                </div>
                <div style={{ ...styles.chartAccent, background: chart.color + '22', borderColor: chart.color + '44' }} />
            </div>

            <ResponsiveContainer width="100%" height={72}>
                <LineChart data={data} margin={{ top: 4, right: 4, bottom: 4, left: 0 }}>
                    <YAxis domain={chart.domain} hide />
                    {chart.thresholds.map((t) => (
                        <ReferenceLine
                            key={t.value}
                            y={t.value}
                            stroke={t.color}
                            strokeDasharray="3 3"
                            strokeWidth={1}
                        />
                    ))}
                    <Tooltip
                        contentStyle={styles.tooltip}
                        itemStyle={{ color: chart.color }}
                        formatter={(v) => [`${v?.toFixed(1)} ${chart.unit}`, chart.label]}
                        labelFormatter={() => ''}
                    />
                    <Line
                        type="monotone"
                        dataKey={chart.key}
                        stroke={chart.color}
                        strokeWidth={2}
                        dot={false}
                        isAnimationActive={false}
                    />
                </LineChart>
            </ResponsiveContainer>
        </div>
    )
}

export default function MinerDetailPanel({ deviceId, onClose, subscribeToDevice }) {
    const [data,   setData]   = useState([])
    const [lastTs, setLastTs] = useState(null)

    // Select the RAW alerts array (stable reference unless the store itself
    // changes). Deriving the filtered list must NOT happen inside the
    // selector — .filter() there returns a new array every render, which
    // breaks Zustand's useSyncExternalStore reference equality check and
    // causes an infinite render loop ("Maximum update depth exceeded").
    const alerts       = useAlertStore((s) => s.alerts)
    const hasCritical  = useAlertStore((s) => s.hasCriticalForDevice(deviceId))
    const criticalAlerts = useMemo(
        () => alerts.filter((a) => a.deviceId === deviceId && a.severity === 'CRITICAL'),
        [alerts, deviceId]
    )

    const unsubRef = useRef(null)

    // Seed the panel with the last known telemetry from the REST API so it
    // shows data immediately on open instead of "Waiting for data..." until
    // the next live push. If live data arrives before the fetch resolves,
    // the seed is discarded (only applied while data is still empty).
    useEffect(() => {
        let cancelled = false
        setData([])
        setLastTs(null)

        getLatestTelemetry(deviceId)
            .then((res) => {
                if (cancelled || !res?.data) return
                const telemetry = res.data
                setData((prev) => (prev.length > 0 ? prev : [telemetryToPoint(telemetry)]))
                setLastTs((prev) => prev ?? telemetry.timestamp)
            })
            .catch(() => { /* no history for this device — panel just waits for live data */ })

        return () => { cancelled = true }
    }, [deviceId])

    // Live telemetry subscription
    useEffect(() => {
        if (!subscribeToDevice) return
        unsubRef.current = subscribeToDevice(deviceId, (telemetry) => {
            setLastTs(telemetry.timestamp)
            setData((prev) => {
                const next = [...prev, telemetryToPoint(telemetry)]
                return next.length > MAX_POINTS ? next.slice(next.length - MAX_POINTS) : next
            })
        })
        return () => unsubRef.current?.()
    }, [deviceId, subscribeToDevice])

    const latest = data.at(-1)

    return (
        <div style={styles.overlay} onClick={onClose}>
            <div style={styles.panel} onClick={(e) => e.stopPropagation()}>

                {/* Critical alarm banner */}
                {hasCritical && (
                    <div style={styles.alarmBanner}>
                        {criticalAlerts.map((a) => (
                            <span key={a.id} style={styles.alarmText}>
                                <AlertTriangle size={13} strokeWidth={2.2} style={{ flexShrink: 0 }} />
                                {a.type} — {a.message}
                            </span>
                        ))}
                    </div>
                )}

                {/* Header */}
                <div style={styles.header}>
                    <div style={styles.headerLeft}>
                        <div style={styles.deviceIdRow}>
                            <div style={styles.onlineDot} />
                            <span style={styles.deviceId}>{deviceId}</span>
                        </div>
                        <span style={styles.timestamp}>
                            {lastTs
                                ? `Last update: ${new Date(lastTs).toLocaleTimeString()}`
                                : 'Waiting for data...'}
                        </span>
                    </div>
                    <button style={styles.closeBtn} onClick={onClose}>
                        <X size={14} strokeWidth={2.2} />
                    </button>
                </div>

                {/* Charts grid */}
                <div style={styles.chartsGrid}>
                    {CHARTS.map((chart) => (
                        <VitalChart key={chart.key} chart={chart} data={data} />
                    ))}
                </div>

                {/* Bottom info bar */}
                <div style={styles.infoBar}>
                    <InfoPill label="Zone"    value={latest?.zone            ?? '—'} />
                    <InfoPill label="RSSI"    value={latest?.wifiRssi != null ? `${latest.wifiRssi} dBm` : '—'} />
                    <InfoPill label="Stress"  value={latest?.stress          ?? '—'} />
                    <InfoPill label="Steps"   value={latest?.steps           ?? '—'} />
                    <InfoPill label="Nearest" value={latest?.nearestWearable || '—'} />
                </div>
            </div>
        </div>
    )
}

function InfoPill({ label, value }) {
    return (
        <div style={styles.pill}>
            <span style={styles.pillLabel}>{label}</span>
            <span style={styles.pillValue}>{value}</span>
        </div>
    )
}

const styles = {
    overlay: {
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,8,0.8)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 200,
    },
    panel: {
        width: '760px',
        background: '#0d1225',
        border: '1px solid #1a2035',
        borderRadius: '12px',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        boxShadow: '0 24px 80px rgba(0,0,0,0.6)',
    },
    alarmBanner: {
        background: 'linear-gradient(90deg, #7f1d1d, #991b1b)',
        borderBottom: '1px solid #ef444460',
        padding: '10px 18px',
        display: 'flex',
        flexDirection: 'column',
        gap: '2px',
        animation: 'pulse 1s infinite',
    },
    alarmText: {
        fontSize: '12px',
        fontWeight: 600,
        color: '#fca5a5',
        letterSpacing: '0.04em',
        display: 'flex',
        alignItems: 'center',
        gap: '6px',
    },
    header: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '16px 20px',
        borderBottom: '1px solid #1a2035',
        background: '#0a0f1e',
    },
    headerLeft: {
        display: 'flex',
        flexDirection: 'column',
        gap: '4px',
    },
    deviceIdRow: {
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
    },
    onlineDot: {
        width: '8px',
        height: '8px',
        borderRadius: '50%',
        background: '#00d4aa',
        boxShadow: '0 0 8px #00d4aa',
        animation: 'pulse 2s infinite',
    },
    deviceId: {
        fontSize: '16px',
        fontWeight: 700,
        color: '#f1f5f9',
        fontFamily: 'monospace',
        letterSpacing: '0.06em',
    },
    timestamp: {
        fontSize: '11px',
        color: '#475569',
        fontFamily: 'monospace',
    },
    closeBtn: {
        background: 'none',
        border: '1px solid #1a2035',
        color: '#475569',
        cursor: 'pointer',
        width: '30px',
        height: '30px',
        borderRadius: '6px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        transition: 'border-color 0.15s, color 0.15s',
    },
    chartsGrid: {
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gap: '1px',
        background: '#1a2035',
    },
    chartCard: {
        background: '#0d1225',
        padding: '14px 18px 8px',
    },
    chartHeader: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: '6px',
    },
    chartMeta: {
        display: 'flex',
        flexDirection: 'column',
        gap: '2px',
    },
    chartLabel: {
        fontSize: '10px',
        fontWeight: 600,
        letterSpacing: '0.08em',
        textTransform: 'uppercase',
    },
    chartValueRow: {
        display: 'flex',
        alignItems: 'baseline',
        gap: '4px',
    },
    chartValue: {
        fontSize: '24px',
        fontWeight: 700,
        fontFamily: 'monospace',
        lineHeight: 1,
        fontVariantNumeric: 'tabular-nums',
    },
    chartUnit: {
        fontSize: '11px',
        fontWeight: 500,
        fontFamily: 'monospace',
    },
    chartAccent: {
        width: '36px',
        height: '36px',
        borderRadius: '8px',
        border: '1px solid',
        flexShrink: 0,
    },
    tooltip: {
        background: '#0a0f1e',
        border: '1px solid #1a2035',
        borderRadius: '6px',
        fontSize: '11px',
    },
    infoBar: {
        display: 'flex',
        borderTop: '1px solid #1a2035',
        background: '#0a0f1e',
    },
    pill: {
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        padding: '12px 8px',
        borderRight: '1px solid #1a2035',
        gap: '3px',
    },
    pillLabel: {
        fontSize: '9px',
        fontWeight: 600,
        color: '#334155',
        letterSpacing: '0.1em',
        textTransform: 'uppercase',
    },
    pillValue: {
        fontSize: '13px',
        fontWeight: 600,
        color: '#94a3b8',
        fontFamily: 'monospace',
    },
}