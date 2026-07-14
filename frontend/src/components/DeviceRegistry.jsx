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
                                    background: isSelected
                                        ? '#0f1e3a'
                                        : i % 2 === 0 ? '#0d1225' : '#0a0f1e',
                                    borderLeft: isSelected
                                        ? '3px solid #00d4aa'
                                        : '3px solid transparent',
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
function hrColor(v)   { if (v == null) return '#e2e8f0'; if (v < 40 || v > 120) return '#ef4444'; if (v > 100) return '#f97316'; return '#00d4aa' }
function spo2Color(v) { if (v == null) return '#e2e8f0'; if (v < 90) return '#ef4444'; if (v < 95) return '#f97316'; return '#00d4aa' }
function tempColor(v) { if (v == null) return '#e2e8f0'; if (v > 39.5) return '#f97316'; return '#e2e8f0' }
function batteryColor(v) { if (v == null) return '#e2e8f0'; if (v < 20) return '#ef4444'; if (v < 40) return '#f97316'; return '#00d4aa' }
function stressColor(s) { if (!s) return '#e2e8f0'; if (s === 'HIGH') return '#ef4444'; if (s === 'MEDIUM') return '#f97316'; return '#00d4aa' }

// ── Styles ───────────────────────────────────────────────
const styles = {
    outer: {
        display: 'flex',
        gap: '14px',
        alignItems: 'flex-start',
    },
    listPanel: {
        flex: 1,
        background: '#0d1225',
        border: '1px solid #1a2035',
        borderRadius: '8px',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        minWidth: 0,
    },
    header: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '11px 16px',
        borderBottom: '1px solid #1a2035',
    },
    title: {
        fontSize: '11.5px',
        fontWeight: 600,
        color: '#475569',
        letterSpacing: '0.08em',
        textTransform: 'uppercase',
    },
    count: {
        fontSize: '11px',
        color: '#334155',
        fontFamily: 'monospace',
        fontVariantNumeric: 'tabular-nums',
    },
    tableHeader: {
        display: 'grid',
        gridTemplateColumns: '2fr 1fr 1.5fr 1fr 1fr',
        padding: '7px 16px',
        borderBottom: '1px solid #1a2035',
        background: '#080d1a',
    },
    col: {
        fontSize: '10px',
        fontWeight: 600,
        color: '#334155',
        letterSpacing: '0.08em',
        textTransform: 'uppercase',
    },
    list: {
        overflowY: 'auto',
        display: 'flex',
        flexDirection: 'column',
    },
    empty: {
        padding: '24px',
        textAlign: 'center',
        fontSize: '12px',
        color: '#334155',
        fontFamily: 'monospace',
    },
    row: {
        display: 'grid',
        gridTemplateColumns: '2fr 1fr 1.5fr 1fr 1fr',
        alignItems: 'center',
        padding: '8px 16px',
        borderBottom: '1px solid #1a203520',
        transition: 'background 0.15s',
    },
    cell: {
        display: 'flex',
        alignItems: 'center',
        gap: '6px',
    },
    deviceId: {
        fontFamily: 'monospace',
        fontWeight: 600,
        color: '#e2e8f0',
        fontSize: '12px',
    },
    statusDot: {
        width: '7px',
        height: '7px',
        borderRadius: '50%',
        flexShrink: 0,
    },

    // ── Detail panel ──
    detailPanel: {
        width: '300px',
        flexShrink: 0,
        background: '#0d1225',
        border: '1px solid #1a2035',
        borderRadius: '8px',
        padding: '16px',
        display: 'flex',
        flexDirection: 'column',
        gap: '13px',
    },
    detailHeader: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
    },
    detailId: {
        fontFamily: 'monospace',
        fontWeight: 700,
        color: '#e2e8f0',
        fontSize: '14px',
    },
    detailType: {
        fontSize: '11px',
        color: '#475569',
        marginTop: '2px',
        textTransform: 'uppercase',
        letterSpacing: '0.06em',
    },
    closeBtn: {
        background: 'none',
        border: '1px solid #1a2035',
        color: '#475569',
        cursor: 'pointer',
        width: '28px',
        height: '28px',
        borderRadius: '6px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
    },
    statusRow: {
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
    },
    statusPill: {
        display: 'flex',
        alignItems: 'center',
        gap: '6px',
        padding: '4px 10px',
        borderRadius: '20px',
        fontSize: '12px',
        fontWeight: 600,
    },
    lastSeenText: {
        fontSize: '11px',
        color: '#334155',
        fontFamily: 'monospace',
    },
    infoGrid: {
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gap: '10px',
        padding: '12px',
        background: '#080d1a',
        borderRadius: '8px',
        border: '1px solid #1a2035',
    },
    infoItem: {
        display: 'flex',
        flexDirection: 'column',
        gap: '3px',
    },
    infoLabel: {
        fontSize: '10px',
        color: '#334155',
        fontWeight: 600,
        letterSpacing: '0.06em',
        textTransform: 'uppercase',
    },
    infoValue: {
        fontSize: '13px',
        fontFamily: 'monospace',
        color: '#e2e8f0',
        fontWeight: 600,
    },
    sectionLabel: {
        fontSize: '10px',
        fontWeight: 600,
        color: '#334155',
        letterSpacing: '0.08em',
        textTransform: 'uppercase',
    },
    chipsGrid: {
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gap: '8px',
    },
    chip: {
        background: '#080d1a',
        border: '1px solid #1a2035',
        borderRadius: '8px',
        padding: '10px 12px',
        display: 'flex',
        flexDirection: 'column',
        gap: '4px',
    },
    chipLabel: {
        fontSize: '10px',
        color: '#475569',
        fontWeight: 600,
        letterSpacing: '0.06em',
        textTransform: 'uppercase',
    },
    chipValue: {
        fontSize: '18px',
        fontFamily: 'monospace',
        fontWeight: 700,
        fontVariantNumeric: 'tabular-nums',
    },
    chipUnit: {
        fontSize: '11px',
        color: '#475569',
        fontWeight: 400,
    },
    liveTag: {
        fontSize: '10px',
        color: '#00d4aa',
        fontWeight: 600,
        letterSpacing: '0.08em',
        textAlign: 'right',
    },
    emptyDetail: {
        width: '300px',
        flexShrink: 0,
        background: '#0d1225',
        border: '1px solid #1a2035',
        borderRadius: '8px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '10px',
        minHeight: '200px',
    },
    emptyText: {
        fontSize: '12px',
        color: '#334155',
        fontFamily: 'monospace',
    },
}