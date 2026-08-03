import { useEffect, useState } from 'react'
import { X, Crosshair, AlertTriangle } from 'lucide-react'
import useDeviceStore from '../store/deviceStore'

function statusStyle(status) {
    if (status === 'online')  return { color: '#00d4aa', label: 'Online'  }
    if (status === 'offline') return { color: '#ef4444', label: 'Offline' }
    return { color: '#64748b', label: status ?? 'Unknown' }
}

function timeAgo(ts) {
    if (!ts) return '—'
    const diff = Math.floor((Date.now() - new Date(ts)) / 1000)
    if (diff < 60)   return `${diff}s ago`
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`
    return `${Math.floor(diff / 3600)}h ago`
}

function VitalChip({ label, value, unit, color }) {
    return (
        <div style={styles.chip}>
            <span style={styles.chipLabel}>{label}</span>
            <span style={{ ...styles.chipValue, color: color ?? '#e2e8f0' }}>
                {value ?? '—'}{value != null && unit ? <span style={styles.chipUnit}> {unit}</span> : null}
            </span>
        </div>
    )
}

export default function DeviceRegistry({ subscribeToDevice }) {
    const devices      = useDeviceStore((s) => s.devices)
    const fetchDevices = useDeviceStore((s) => s.fetchDevices)
    const loading      = useDeviceStore((s) => s.loading)

    const [selectedId, setSelectedId] = useState(null)

    useEffect(() => { fetchDevices() }, [])

    // NOTE: no per-device subscribeToDevice call here. The detail panel below
    // reads live vitals from deviceStore.lastVitals, which the broadcast
    // /topic/telemetry handler in useWebSocket already keeps up to date.
    // The previous code called subscribeToDevice(selectedId) WITHOUT a
    // callback, which registered `undefined` in the hook's listener Set —
    // the next telemetry for that device then threw a TypeError inside the
    // STOMP message handler and silently killed every listener registered
    // after it (e.g. an open MinerDetailPanel for the same device).

    const selected = selectedId ? devices.find((d) => d.deviceId === selectedId) : null
    const vitals   = selected?.lastVitals ?? {}

    return (
        <div style={styles.outer}>
            {/* ── Left: device list ── */}
            <div style={styles.listPanel}>
                <div style={styles.header}>
                    <span style={styles.title}>Device Registry</span>
                    <span style={styles.count}>{devices.length} devices</span>
                </div>

                <div style={styles.tableHeader}>
                    {['Device ID', 'Status', 'Zone', 'Last Seen', 'Type'].map((h) => (
                        <span key={h} style={styles.col}>{h}</span>
                    ))}
                </div>

                <div style={styles.list}>
                    {loading && <div style={styles.empty}>Loading devices...</div>}
                    {!loading && devices.length === 0 && (
                        <div style={styles.empty}>No devices registered</div>
                    )}
                    {devices.map((device, i) => {
                        const st        = statusStyle(device.status)
                        const isSelected = device.deviceId === selectedId
                        return (
                            <div
                                key={device.deviceId}
                                onClick={() => setSelectedId(isSelected ? null : device.deviceId)}
                                style={{
                                    ...styles.row,
                                    // background: isSelected
                                    //     ? '#0f1e3a'
                                    //     : i % 2 === 0 ? '#0d1225' : '#0a0f1e',
                                    // borderLeft: isSelected
                                    //     ? '3px solid #00d4aa'
                                    //     : '3px solid transparent',
                                    background: isSelected
                                        ? '#EFF6FF'
                                        : i % 2 === 0
                                            ? '#FFFFFF'
                                            : '#F9FAFB',
                                    borderLeft: isSelected
                                        ? '4px solid #2563EB'
                                        : '4px solid transparent',
                                    cursor: 'pointer',
                                }}
                            >
                                <span style={styles.deviceId}>{device.deviceId}</span>
                                <span style={styles.cell}>
                                    <span style={{ ...styles.statusDot, background: st.color, boxShadow: `0 0 6px ${st.color}88` }} />
                                    <span style={{ color: st.color, fontSize: '12px', fontWeight: 500 }}>
                                        {st.label}
                                    </span>
                                </span>
                                <span style={{ ...styles.cell, color: '#64748b', fontFamily: 'monospace', fontSize: '12px' }}>
                                    {device.currentZone ?? '—'}
                                </span>
                                <span style={{ ...styles.cell, color: '#475569', fontFamily: 'monospace', fontSize: '11px' }}>
                                    {timeAgo(device.lastSeen)}
                                </span>
                                <span style={{ ...styles.cell, color: '#334155', fontFamily: 'monospace', fontSize: '11px' }}>
                                    {device.type ?? 'wearable'}
                                </span>
                            </div>
                        )
                    })}
                </div>
            </div>

            {/* ── Right: detail panel ── */}
            {selected ? (
                <div style={styles.detailPanel}>
                    {/* Header */}
                    <div style={styles.detailHeader}>
                        <div>
                            <div style={styles.detailId}>{selected.deviceId}</div>
                            <div style={styles.detailType}>{selected.type ?? 'wearable'}</div>
                        </div>
                        <button onClick={() => setSelectedId(null)} style={styles.closeBtn}>
                            <X size={14} strokeWidth={2.2} />
                        </button>
                    </div>

                    {/* Status row */}
                    <div style={styles.statusRow}>
                        {(() => {
                            const st = statusStyle(selected.status)
                            return (
                                <span style={{ ...styles.statusPill, background: `${st.color}22`, color: st.color, border: `1px solid ${st.color}44` }}>
                                    <span style={{ ...styles.statusDot, background: st.color, boxShadow: `0 0 5px ${st.color}88` }} />
                                    {st.label}
                                </span>
                            )
                        })()}
                        <span style={styles.lastSeenText}>Last seen {timeAgo(selected.lastSeen)}</span>
                    </div>

                    {/* Info grid */}
                    <div style={styles.infoGrid}>
                        <div style={styles.infoItem}>
                            <span style={styles.infoLabel}>Zone</span>
                            <span style={styles.infoValue}>{selected.currentZone ?? '—'}</span>
                        </div>
                        <div style={styles.infoItem}>
                            <span style={styles.infoLabel}>Battery</span>
                            <span style={{ ...styles.infoValue, color: batteryColor(vitals.battery) }}>
                                {vitals.battery != null ? `${vitals.battery}%` : '—'}
                            </span>
                        </div>
                        <div style={styles.infoItem}>
                            <span style={styles.infoLabel}>RSSI</span>
                            <span style={styles.infoValue}>
                                {vitals.wifiRssi != null ? `${vitals.wifiRssi} dBm` : '—'}
                            </span>
                        </div>
                        <div style={styles.infoItem}>
                            <span style={styles.infoLabel}>Steps</span>
                            <span style={styles.infoValue}>{vitals.steps ?? '—'}</span>
                        </div>
                        <div style={styles.infoItem}>
                            <span style={styles.infoLabel}>Stress</span>
                            <span style={{ ...styles.infoValue, color: stressColor(vitals.stress) }}>
                                {vitals.stress ?? '—'}
                            </span>
                        </div>
                        <div style={styles.infoItem}>
                            <span style={styles.infoLabel}>Fall Alert</span>
                            <span style={{ ...styles.infoValue, color: vitals.fallAlert ? '#ef4444' : '#00d4aa', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                {vitals.fallAlert == null
                                    ? '—'
                                    : vitals.fallAlert
                                        ? <><AlertTriangle size={12} strokeWidth={2.2} /> DETECTED</>
                                        : 'None'}
                            </span>
                        </div>
                    </div>

                    {/* Vitals chips */}
                    <div style={styles.sectionLabel}>LIVE VITALS</div>
                    <div style={styles.chipsGrid}>
                        <VitalChip label="Heart Rate" value={vitals.heartRate != null ? Math.round(vitals.heartRate) : null} unit="bpm" color={hrColor(vitals.heartRate)} />
                        <VitalChip label="SpO₂"       value={vitals.spo2      != null ? vitals.spo2.toFixed(1)             : null} unit="%" color={spo2Color(vitals.spo2)} />
                        <VitalChip label="Temperature" value={vitals.temperature != null ? vitals.temperature.toFixed(1)   : null} unit="°C" color={tempColor(vitals.temperature)} />
                        <VitalChip label="HRV"         value={vitals.hrv       != null ? Math.round(vitals.hrv)            : null} unit="ms" color="#6366f1" />
                    </div>

                    <div style={styles.liveTag}>● LIVE</div>
                </div>
            ) : (
                <div style={styles.emptyDetail}>
                    <Crosshair size={26} strokeWidth={1.5} style={{ color: '#1a2035' }} />
                    <div style={styles.emptyText}>Select a device to view details</div>
                </div>
            )}
        </div>
    )
}

// ── Color helpers ────────────────────────────────────────
function hrColor(v) {
    if (v == null) return '#374151'
    if (v < 40 || v > 120) return '#DC2626'
    if (v > 100) return '#D97706'
    return '#10B981'
}

function spo2Color(v) {
    if (v == null) return '#374151'
    if (v < 90) return '#DC2626'
    if (v < 95) return '#D97706'
    return '#10B981'
}

function tempColor(v) {
    if (v == null) return '#374151'
    if (v > 39.5) return '#D97706'
    return '#374151'
}

function batteryColor(v) {
    if (v == null) return '#374151'
    if (v < 20) return '#DC2626'
    if (v < 40) return '#D97706'
    return '#10B981'
}

function stressColor(s) {
    if (!s) return '#374151'
    if (s === 'HIGH') return '#DC2626'
    if (s === 'MEDIUM') return '#D97706'
    return '#10B981'
}

// ── Styles ───────────────────────────────────────────────
const styles = {
    outer: {
        display: 'flex',
        gap: '20px',
        alignItems: 'flex-start',
    },

    listPanel: {
        flex: 1,
        background: '#FFFFFF',
        border: '1px solid #E5E7EB',
        borderRadius: '12px',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        minWidth: 0,
        boxShadow: '0 2px 6px rgba(0,0,0,0.08)',
    },

    header: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '18px 20px',
        borderBottom: '1px solid #E5E7EB',
        background: '#F9FAFB',
    },

    title: {
        fontSize: '14px',
        fontWeight: 600,
        color: '#111827',
        letterSpacing: '0.05em',
        textTransform: 'uppercase',
    },

    count: {
        fontSize: '12px',
        color: '#6B7280',
        fontFamily: 'monospace',
        fontVariantNumeric: 'tabular-nums',
    },

    tableHeader: {
        display: 'grid',
        gridTemplateColumns: '2fr 1fr 1.5fr 1fr 1fr',
        padding: '12px 20px',
        borderBottom: '1px solid #E5E7EB',
        background: '#F3F4F6',
    },

    col: {
        fontSize: '11px',
        fontWeight: 700,
        color: '#6B7280',
        letterSpacing: '0.06em',
        textTransform: 'uppercase',
    },

    list: {
        overflowY: 'auto',
        display: 'flex',
        flexDirection: 'column',
    },

    empty: {
        padding: '40px',
        textAlign: 'center',
        fontSize: '14px',
        color: '#6B7280',
    },

    row: {
        display: 'grid',
        gridTemplateColumns: '2fr 1fr 1.5fr 1fr 1fr',
        alignItems: 'center',
        padding: '14px 20px',
        borderBottom: '1px solid #F3F4F6',
        transition: 'all .2s ease',
    },

    cell: {
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
    },

    deviceId: {
        fontFamily: 'monospace',
        fontWeight: 600,
        color: '#111827',
        fontSize: '13px',
    },

    statusDot: {
        width: '8px',
        height: '8px',
        borderRadius: '50%',
        flexShrink: 0,
    },

    // ── Detail panel ──
    detailPanel: {
        width: '320px',
        flexShrink: 0,
        background: '#FFFFFF',
        border: '1px solid #E5E7EB',
        borderRadius: '12px',
        padding: '20px',
        display: 'flex',
        flexDirection: 'column',
        gap: '16px',
        boxShadow: '0 2px 6px rgba(0,0,0,0.08)',
    },

    detailHeader: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
    },

    detailId: {
        fontFamily: 'monospace',
        fontWeight: 700,
        color: '#111827',
        fontSize: '16px',
    },

    detailType: {
        fontSize: '11px',
        color: '#6B7280',
        marginTop: '3px',
        textTransform: 'uppercase',
        letterSpacing: '0.06em',
    },

    closeBtn: {
        background: '#F9FAFB',
        border: '1px solid #D1D5DB',
        color: '#6B7280',
        cursor: 'pointer',
        width: '32px',
        height: '32px',
        borderRadius: '8px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
    },

    statusRow: {
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
    },

    statusPill: {
        display: 'flex',
        alignItems: 'center',
        gap: '6px',
        padding: '6px 12px',
        borderRadius: '999px',
        fontSize: '12px',
        fontWeight: 600,
    },

    lastSeenText: {
        fontSize: '11px',
        color: '#6B7280',
        fontFamily: 'monospace',
    },

    infoGrid: {
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gap: '12px',
        padding: '16px',
        background: '#F9FAFB',
        borderRadius: '10px',
        border: '1px solid #E5E7EB',
    },

    infoItem: {
        display: 'flex',
        flexDirection: 'column',
        gap: '4px',
    },

    infoLabel: {
        fontSize: '11px',
        color: '#6B7280',
        fontWeight: 600,
        letterSpacing: '0.05em',
        textTransform: 'uppercase',
    },

    infoValue: {
        fontSize: '14px',
        fontFamily: 'monospace',
        color: '#111827',
        fontWeight: 600,
    },

    sectionLabel: {
        fontSize: '11px',
        fontWeight: 700,
        color: '#6B7280',
        letterSpacing: '0.06em',
        textTransform: 'uppercase',
    },

    chipsGrid: {
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gap: '10px',
    },

    chip: {
        background: '#F9FAFB',
        border: '1px solid #E5E7EB',
        borderRadius: '10px',
        padding: '12px',
        display: 'flex',
        flexDirection: 'column',
        gap: '6px',
    },

    chipLabel: {
        fontSize: '11px',
        color: '#6B7280',
        fontWeight: 600,
        letterSpacing: '0.05em',
        textTransform: 'uppercase',
    },

    chipValue: {
        fontSize: '20px',
        fontFamily: 'monospace',
        fontWeight: 700,
        fontVariantNumeric: 'tabular-nums',
    },

    chipUnit: {
        fontSize: '11px',
        color: '#6B7280',
        fontWeight: 500,
    },

    liveTag: {
        fontSize: '11px',
        color: '#10B981',
        fontWeight: 700,
        letterSpacing: '0.06em',
        textAlign: 'right',
    },

    emptyDetail: {
        width: '320px',
        flexShrink: 0,
        background: '#FFFFFF',
        border: '1px solid #E5E7EB',
        borderRadius: '12px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '14px',
        minHeight: '240px',
        boxShadow: '0 2px 6px rgba(0,0,0,0.08)',
    },

    emptyText: {
        fontSize: '14px',
        color: '#6B7280',
        fontWeight: 500,
    },
}