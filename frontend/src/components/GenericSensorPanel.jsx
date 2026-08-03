import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import useGenericSensorStore from '../store/genericSensorStore'
import { LineChart, Line, ResponsiveContainer, Tooltip, YAxis } from 'recharts'

const MAX_HISTORY = 40  // points kept per reading key

export default function GenericSensorPanel({ deviceId, onClose }) {
    const getLatestForDevice = useGenericSensorStore((s) => s.getLatestForDevice)
    const latest = getLatestForDevice(deviceId)

    // history[key] = [{ value, ts }]
    const historyRef = useRef({})
    const [history, setHistory] = useState({})

    // Subscribe to live updates from the store
    useEffect(() => {
        const unsub = useGenericSensorStore.subscribe(
            (state) => state.latestByDevice[deviceId],
            (reading) => {
                if (!reading) return
                const ts = Date.now()
                const next = { ...historyRef.current }
                Object.entries(reading.readings ?? {}).forEach(([key, value]) => {
                    if (!next[key]) next[key] = []
                    next[key] = [...next[key], { value, ts }].slice(-MAX_HISTORY)
                })
                historyRef.current = next
                setHistory({ ...next })
            }
        )
        return unsub
    }, [deviceId])

    // Seed history from current reading on open
    useEffect(() => {
        if (!latest?.readings) return
        const seed = {}
        const ts = Date.now()
        Object.entries(latest.readings).forEach(([key, value]) => {
            seed[key] = [{ value, ts }]
        })
        historyRef.current = seed
        setHistory(seed)
    }, [])

    const readingKeys = Object.keys(latest?.readings ?? {})

    return (
        <div style={styles.overlay} onClick={onClose}>
            <div style={styles.panel} onClick={(e) => e.stopPropagation()}>

                {/* Header */}
                <div style={styles.header}>
                    <div style={styles.headerLeft}>
                        <span style={styles.deviceId}>{deviceId}</span>
                        <span style={styles.badge}>{latest?.sensorType ?? '—'}</span>
                        <span style={styles.zone}>{latest?.zone ?? '—'}</span>
                    </div>
                    <div style={styles.headerRight}>
                        <span style={styles.live}>● LIVE</span>
                        <button style={styles.closeBtn} onClick={onClose}>
                            <X size={13} strokeWidth={2.2} />
                        </button>
                    </div>
                </div>

                {/* Reading charts */}
                {readingKeys.length === 0 ? (
                    <div style={styles.empty}>No readings received yet</div>
                ) : (
                    <div style={styles.grid}>
                        {readingKeys.map((key) => {
                            const pts   = history[key] ?? []
                            const current = latest?.readings?.[key]
                            const data  = pts.map((p) => ({ value: p.value }))
                            const min   = pts.length ? Math.min(...pts.map((p) => p.value)) : 0
                            const max   = pts.length ? Math.max(...pts.map((p) => p.value)) : 1

                            return (
                                <div key={key} style={styles.card}>
                                    <div style={styles.cardHeader}>
                                        <span style={styles.cardLabel}>
                                            {key.replace(/_/g, ' ').toUpperCase()}
                                        </span>
                                        <span style={styles.cardValue}>
                                            {current != null
                                                ? current.toFixed(2).replace(/\.?0+$/, '')
                                                : '—'}
                                        </span>
                                    </div>
                                    <div style={styles.chartWrap}>
                                        <ResponsiveContainer width="100%" height={64}>
                                            <LineChart data={data}>
                                                <YAxis
                                                    domain={[min * 0.95, max * 1.05]}
                                                    hide
                                                />
                                                <Tooltip
                                                    contentStyle={tooltipStyle}
                                                    formatter={(v) => [v.toFixed(3), key]}
                                                    labelFormatter={() => ''}
                                                />
                                                <Line
                                                    type="monotone"
                                                    dataKey="value"
                                                    stroke="#2563EB"
                                                    strokeWidth={1.5}
                                                    dot={false}
                                                    isAnimationActive={false}
                                                />
                                            </LineChart>
                                        </ResponsiveContainer>
                                    </div>
                                    <div style={styles.cardFooter}>
                                        <span style={styles.rangeLabel}>
                                            min {min.toFixed(2)} · max {max.toFixed(2)}
                                        </span>
                                        <span style={styles.pts}>{pts.length} pts</span>
                                    </div>
                                </div>
                            )
                        })}
                    </div>
                )}

                {/* Footer */}
                <div style={styles.footer}>
                    <span style={styles.ts}>
                        Last update:{' '}
                        {latest?.timestamp
                            ? new Date(latest.timestamp).toLocaleTimeString()
                            : '—'}
                    </span>
                    <span style={styles.hint}>Updates live via WebSocket</span>
                </div>
            </div>
        </div>
    )
}

const tooltipStyle = {
    background: '#FFFFFF',
    border: '1px solid #E5E7EB',
    borderRadius: '6px',
    fontSize: '11px',
    fontFamily: 'monospace',
    color: '#374151',
    boxShadow: '0 4px 12px rgba(0,0,0,0.12)',
}

const styles = {
    overlay: {
        position: 'fixed',
        inset: 0,
        background: 'rgba(17,24,39,0.45)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 300,
    },
    panel: {
        background: '#FFFFFF',
        border: '1px solid #E5E7EB',
        borderRadius: '12px',
        width: '780px',
        maxWidth: '95vw',
        maxHeight: '85vh',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        boxShadow: '0 20px 40px rgba(0,0,0,0.15)',
    },
    header: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '14px 18px',
        borderBottom: '1px solid #E5E7EB',
        background: '#F9FAFB',
    },
    headerLeft: {
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
    },
    headerRight: {
        display: 'flex',
        alignItems: 'center',
        gap: '14px',
    },
    deviceId: {
        fontSize: '14px',
        fontWeight: 700,
        color: '#111827',
        fontFamily: 'monospace',
    },
    badge: {
        fontSize: '10px',
        fontWeight: 700,
        color: '#2563EB',
        background: '#EFF6FF',
        border: '1px solid #BFDBFE',
        borderRadius: '4px',
        padding: '2px 8px',
        fontFamily: 'monospace',
        letterSpacing: '0.08em',
    },
    zone: {
        fontSize: '11px',
        color: '#6B7280',
        fontFamily: 'monospace',
    },
    live: {
        fontSize: '10px',
        fontWeight: 700,
        color: '#10B981',
        fontFamily: 'monospace',
        letterSpacing: '0.1em',
    },
    closeBtn: {
        background: '#FFFFFF',
        border: '1px solid #D1D5DB',
        color: '#6B7280',
        cursor: 'pointer',
        width: '28px',
        height: '28px',
        borderRadius: '6px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
    },
    grid: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
        gap: '1px',
        background: '#E5E7EB',
        flex: 1,
        overflowY: 'auto',
    },
    card: {
        background: '#FFFFFF',
        padding: '14px',
        display: 'flex',
        flexDirection: 'column',
        gap: '6px',
    },
    cardHeader: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'baseline',
    },
    cardLabel: {
        fontSize: '9px',
        fontWeight: 700,
        color: '#6B7280',
        letterSpacing: '0.1em',
        fontFamily: 'monospace',
    },
    cardValue: {
        fontSize: '22px',
        fontWeight: 700,
        color: '#2563EB',
        fontFamily: 'monospace',
        fontVariantNumeric: 'tabular-nums',
    },
    chartWrap: {
        flex: 1,
    },
    cardFooter: {
        display: 'flex',
        justifyContent: 'space-between',
    },
    rangeLabel: {
        fontSize: '9px',
        color: '#6B7280',
        fontFamily: 'monospace',
    },
    pts: {
        fontSize: '9px',
        color: '#9CA3AF',
        fontFamily: 'monospace',
    },
    footer: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '8px 18px',
        borderTop: '1px solid #E5E7EB',
        background: '#F9FAFB',
    },
    ts: {
        fontSize: '10px',
        color: '#6B7280',
        fontFamily: 'monospace',
    },
    hint: {
        fontSize: '10px',
        color: '#9CA3AF',
        fontFamily: 'monospace',
    },
    empty: {
        padding: '40px',
        textAlign: 'center',
        fontSize: '12px',
        color: '#6B7280',
        fontFamily: 'monospace',
        flex: 1,
    },
}