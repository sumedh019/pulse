import { useEffect, useRef, useState } from 'react'
import { Download, ChevronRight, AlertTriangle, Trash2 } from 'lucide-react'
import { getAllDevices, getTelemetryHistory } from '../services/api'
import useGenericSensorStore from '../store/genericSensorStore'
import useLogStore from '../store/logStore'
import GenericSensorPanel from '../components/GenericSensorPanel'

const MAX_ROWS = 500

// ── helpers ──────────────────────────────────────────────
function hrColor(v)   { if (v == null) return '#94a3b8'; if (v < 40 || v > 120) return '#ef4444'; return '#94a3b8' }
function spo2Color(v) { if (v == null) return '#94a3b8'; if (v < 90) return '#f97316'; return '#94a3b8' }
function tempColor(v) { if (v == null) return '#94a3b8'; if (v > 39.5) return '#f97316'; return '#94a3b8' }

function toISODate(ts) {
    return new Date(ts).toISOString().slice(0, 10)
}

function localDayRange(fromDateStr, toDateStr) {
    const [fy, fm, fd] = fromDateStr.split('-').map(Number)
    const [ty, tm, td] = toDateStr.split('-').map(Number)
    return {
        fromISO: new Date(fy, fm - 1, fd, 0, 0, 0).toISOString(),
        toISO:   new Date(ty, tm - 1, td, 23, 59, 59, 999).toISOString(),
    }
}

const TYPE_STYLES = {
    TELEMETRY:      { color: '#00d4aa', label: 'TELEMETRY' },
    ZONE_EVENT:     { color: '#6366f1', label: 'ZONE' },
    GENERIC_SENSOR: { color: '#f97316', label: 'SENSOR' },
}

function rowZone(row) {
    return row.type === 'TELEMETRY' ? (row.place ?? '—') : (row.zone ?? '—')
}

function rowExtra(row) {
    if (row.type === 'ZONE_EVENT') {
        const parts = []
        if (row.rssi != null) parts.push(`rssi ${row.rssi}`)
        if (row.status)       parts.push(row.status)
        return parts.length ? parts.join(' · ') : '—'
    }
    if (row.type === 'GENERIC_SENSOR') {
        const entries = Object.entries(row.readings ?? {})
        if (entries.length === 0) return '—'
        return entries
            .map(([k, v]) => `${k}: ${typeof v === 'number' ? v.toFixed(1).replace(/\.0$/, '') : v}`)
            .join('  ')
    }
    return row.wifiRssi != null ? `rssi ${row.wifiRssi}` : '—'
}

function exportCSV(rows) {
    const keySet = new Set()
    rows.forEach((r) => Object.keys(r).forEach((k) => { if (k !== '_key') keySet.add(k) }))
    const headers = [...keySet]
    const lines = [
        headers.join(','),
        ...rows.map((r) => headers.map((h) => {
            const v = r[h]
            if (v == null) return ''
            if (typeof v === 'object') return `"${JSON.stringify(v).replace(/"/g, '""')}"`
            if (typeof v === 'string' && (v.includes(',') || v.includes('"'))) return `"${v.replace(/"/g, '""')}"`
            return v
        }).join(','))
    ]
    const blob = new Blob([lines.join('\n')], { type: 'text/csv' })
    const url  = URL.createObjectURL(blob)
    const a    = document.createElement('a')
    a.href     = url
    a.download = `pulse_datalogs_${Date.now()}.csv`
    a.click()
    URL.revokeObjectURL(url)
}

// ── main component ───────────────────────────────────────
export default function DataLogsPage({ subscribeToStream }) {
    const [activeTab, setActiveTab]       = useState('telemetry')
    const [rangeRows, setRangeRows]       = useState([])
    const [devices, setDevices]           = useState([])
    const [loading, setLoading]           = useState(false)
    const [openPanel, setOpenPanel]       = useState(null)

    const [fromDate, setFromDate]         = useState('')
    const [toDate, setToDate]             = useState('')
    const [deviceFilter, setDeviceFilter] = useState('all')
    const [rangeMode, setRangeMode]       = useState(false)

    // Persistent live rows — survive page navigation
    const liveRows  = useLogStore((s) => s.liveRows)
    const addRow    = useLogStore((s) => s.addRow)
    const clearRows = useLogStore((s) => s.clearRows)

    const seqRef = useRef(useLogStore.getState().liveRows.length)

    const fetchLatest = useGenericSensorStore((s) => s.fetchLatest)
    const getAllLatest = useGenericSensorStore((s) => s.getAllLatest)
    const genericRows = getAllLatest()

    useEffect(() => {
        getAllDevices()
            .then(({ data }) => setDevices(data))
            .catch((e) => console.error('DataLogsPage device load error:', e))
        fetchLatest()
    }, [])

    // Subscribe to live stream — addRow goes to the store, not local state
    useEffect(() => {
        if (!subscribeToStream) return
        const unsub = subscribeToStream((event) => {

            console.log("[LOGS] Event:", event);

            addRow(event, ++seqRef.current)
        })
        return unsub
    }, [subscribeToStream])

    async function applyRange() {
        if (!fromDate || !toDate) return
        setLoading(true)
        try {
            const { fromISO, toISO } = localDayRange(fromDate, toDate)
            const targets = deviceFilter === 'all' ? devices : devices.filter((d) => d.deviceId === deviceFilter)
            const results = await Promise.all(
                targets.map((d) =>
                    getTelemetryHistory(d.deviceId, fromISO, toISO)
                        .then((r) => r.data)
                        .catch(() => [])
                )
            )
            const rows = results.flat().map((t) => ({ ...t, _key: ++seqRef.current, type: 'TELEMETRY' }))
            rows.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
            setRangeRows(rows)
            setRangeMode(true)
        } catch (e) {
            console.error('Range fetch error:', e)
        }
        setLoading(false)
    }

    function clearRange() {
        setFromDate('')
        setToDate('')
        setRangeRows([])
        setRangeMode(false)
    }

    const sourceRows  = rangeMode ? rangeRows : liveRows
    const visibleRows = deviceFilter === 'all'
        ? sourceRows
        : sourceRows.filter((r) => r.deviceId === deviceFilter)

    return (
        <div style={styles.page}>
            <div style={styles.header}>
                <span style={styles.title}>Data Logs</span>
                <span style={styles.sub}>
                    {rangeMode
                        ? `${visibleRows.length} historical records in selected range (telemetry)`
                        : `Live stream — newest first · ${visibleRows.length} rows${deviceFilter !== 'all' ? ` · ${deviceFilter}` : ''}`}
                </span>
            </div>

            <div style={styles.tabBar}>
                <button
                    style={{ ...styles.tab, ...(activeTab === 'telemetry' ? styles.tabActive : {}) }}
                    onClick={() => setActiveTab('telemetry')}
                >
                    Live Stream
                </button>
                <button
                    style={{ ...styles.tab, ...(activeTab === 'sensors' ? styles.tabActive : {}) }}
                    onClick={() => setActiveTab('sensors')}
                >
                    Generic Sensors
                    {genericRows.length > 0 && (
                        <span style={styles.badge}>{genericRows.length}</span>
                    )}
                </button>
            </div>

            {activeTab === 'telemetry' && (
                <>
                    <div style={styles.filterBar}>
                        <div style={styles.filterGroup}>
                            <label style={styles.filterLabel}>FROM</label>
                            <input
                                type="date"
                                value={fromDate}
                                onChange={(e) => setFromDate(e.target.value)}
                                style={styles.dateInput}
                                max={toISODate(Date.now())}
                            />
                        </div>
                        <div style={styles.filterGroup}>
                            <label style={styles.filterLabel}>TO</label>
                            <input
                                type="date"
                                value={toDate}
                                onChange={(e) => setToDate(e.target.value)}
                                style={styles.dateInput}
                                max={toISODate(Date.now())}
                            />
                        </div>
                        <div style={styles.filterGroup}>
                            <label style={styles.filterLabel}>DEVICE</label>
                            <select
                                value={deviceFilter}
                                onChange={(e) => setDeviceFilter(e.target.value)}
                                style={styles.selectInput}
                            >
                                <option value="all">All devices</option>
                                {devices.map((d) => (
                                    <option key={d.deviceId} value={d.deviceId}>{d.deviceId}</option>
                                ))}
                            </select>
                        </div>
                        <div style={styles.filterActions}>
                            <button
                                onClick={applyRange}
                                disabled={!fromDate || !toDate}
                                style={{
                                    ...styles.btn,
                                    ...((!fromDate || !toDate) ? styles.btnDisabled : styles.btnPrimary)
                                }}
                            >
                                Apply Range
                            </button>
                            {rangeMode && (
                                <button onClick={clearRange} style={{ ...styles.btn, ...styles.btnGhost }}>
                                    Back to Live
                                </button>
                            )}
                            {!rangeMode && liveRows.length > 0 && (
                                <button
                                    onClick={clearRows}
                                    style={{ ...styles.btn, ...styles.btnGhost, display: 'flex', alignItems: 'center', gap: '6px' }}
                                >
                                    <Trash2 size={12} strokeWidth={2.2} />
                                    Clear
                                </button>
                            )}
                            <button
                                onClick={() => exportCSV(visibleRows)}
                                disabled={visibleRows.length === 0}
                                style={{
                                    ...styles.btn,
                                    ...styles.exportBtn,
                                    ...(visibleRows.length === 0 ? styles.btnDisabled : styles.btnExport)
                                }}
                            >
                                <Download size={13} strokeWidth={2.2} />
                                Export CSV
                            </button>
                        </div>
                    </div>

                    <div style={styles.wrapper}>
                        <div style={styles.tableHeader}>
                            {['Time', 'Type', 'Device', 'Zone', 'HR (bpm)', 'SpO₂ (%)', 'Temp (°C)', 'HRV (ms)', 'Steps', 'Stress', 'Fall', 'Info'].map((h) => (
                                <span key={h} style={styles.th}>{h}</span>
                            ))}
                        </div>
                        <div style={styles.tableBody}>
                            {loading && <div style={styles.empty}>Loading...</div>}
                            {!loading && visibleRows.length === 0 && (
                                <div style={styles.empty}>
                                    {rangeMode
                                        ? 'No records in selected range'
                                        : 'Waiting for live data — rows appear as messages arrive'}
                                </div>
                            )}
                            {!loading && visibleRows.map((r, i) => {
                                const typeStyle = TYPE_STYLES[r.type] ?? { color: '#64748b', label: r.type }
                                const isTelemetry = r.type === 'TELEMETRY'
                                return (
                                    <div key={r._key} style={{
                                        ...styles.row,
                                        background: i % 2 === 0 ? '#FFFFFF' : '#F8FAFC',
                                    }}>
                                        <span style={{ ...styles.td, ...styles.mono, color: '#334155', fontSize: '10px' }}>
                                            {r.timestamp
                                                ? new Date(r.timestamp).toLocaleTimeString()
                                                : r.receivedAt
                                                    ? new Date(r.receivedAt).toLocaleTimeString()
                                                    : '—'}
                                        </span>
                                        <span style={styles.td}>
                                            <span style={{
                                                ...styles.typePill,
                                                color: typeStyle.color,
                                                background: `${typeStyle.color}18`,
                                                border: `1px solid ${typeStyle.color}40`,
                                            }}>
                                                {typeStyle.label}
                                            </span>
                                        </span>
                                        <span style={{ ...styles.td, ...styles.mono, color: '#cbd5e1' }}>{r.deviceId ?? '—'}</span>
                                        <span style={{ ...styles.td, ...styles.mono, color: '#64748b' }}>{rowZone(r)}</span>
                                        <span style={{ ...styles.td, color: hrColor(r.heartRate) }}>{isTelemetry ? (r.heartRate?.toFixed(1) ?? '—') : '—'}</span>
                                        <span style={{ ...styles.td, color: spo2Color(r.spo2) }}>{isTelemetry ? (r.spo2?.toFixed(1) ?? '—') : '—'}</span>
                                        <span style={{ ...styles.td, color: tempColor(r.temperature) }}>{isTelemetry ? (r.temperature?.toFixed(1) ?? '—') : '—'}</span>
                                        <span style={{ ...styles.td, ...styles.mono }}>{isTelemetry ? (r.hrv?.toFixed(0) ?? '—') : '—'}</span>
                                        <span style={{ ...styles.td, ...styles.mono }}>{isTelemetry ? (r.steps ?? '—') : '—'}</span>
                                        <span style={{ ...styles.td, ...styles.mono }}>{isTelemetry ? (r.stress ?? '—') : '—'}</span>
                                        <span style={{ ...styles.td, color: r.fallAlert ? '#ef4444' : '#334155', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                            {!isTelemetry
                                                ? '—'
                                                : r.fallAlert
                                                    ? <><AlertTriangle size={11} strokeWidth={2.2} /> YES</>
                                                    : 'NO'}
                                        </span>
                                        <span style={{ ...styles.td, ...styles.mono, color: '#475569', fontSize: '10.5px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                            {rowExtra(r)}
                                        </span>
                                    </div>
                                )
                            })}
                        </div>
                    </div>
                </>
            )}

            {activeTab === 'sensors' && (
                <div style={styles.wrapper}>
                    {genericRows.length === 0 ? (
                        <div style={styles.empty}>No generic sensor data received yet</div>
                    ) : (
                        <>
                            <div style={styles.gsHint}>
                                Click a row to open the live sensor panel
                            </div>
                            {genericRows.map((gs) => (
                                <GenericSensorRow
                                    key={gs.deviceId}
                                    reading={gs}
                                    onClick={() => setOpenPanel(gs.deviceId)}
                                />
                            ))}
                        </>
                    )}
                </div>
            )}

            {openPanel && (
                <GenericSensorPanel
                    deviceId={openPanel}
                    onClose={() => setOpenPanel(null)}
                />
            )}
        </div>
    )
}

// ── GenericSensorRow ─────────────────────────
function GenericSensorRow({ reading, onClick }) {
    const entries = Object.entries(reading.readings ?? {})
    return (
        <div style={gsStyles.row} onClick={onClick}>
            <div style={gsStyles.meta}>
                <span style={gsStyles.deviceId}>{reading.deviceId}</span>
                <span style={gsStyles.type}>{reading.sensorType}</span>
                <span style={gsStyles.zone}>{reading.zone ?? '—'}</span>
                <span style={gsStyles.ts}>
                    {reading.timestamp ? new Date(reading.timestamp).toLocaleTimeString() : '—'}
                </span>
            </div>
            <div style={gsStyles.readings}>
                {entries.length === 0 ? (
                    <span style={gsStyles.noReadings}>no readings</span>
                ) : (
                    entries.map(([key, value]) => (
                        <div key={key} style={gsStyles.chip}>
                            <span style={gsStyles.chipLabel}>{key.replace(/_/g, ' ').toUpperCase()}</span>
                            <span style={gsStyles.chipValue}>
                                {typeof value === 'number' ? value.toFixed(2).replace(/\.?0+$/, '') : value}
                            </span>
                        </div>
                    ))
                )}
            </div>
            <div style={gsStyles.arrow}>
                <ChevronRight size={16} strokeWidth={2} />
            </div>
        </div>
    )
}

// ── Styles ───────────────────────────────────────────────────────────────────
const GRID = '1fr 1.1fr 1.4fr 1fr repeat(7, 0.85fr) 1.8fr'

const styles = {
    page: {
        display: 'flex',
        flexDirection: 'column',
        gap: '22px',
    },

    header: {
        display: 'flex',
        flexDirection: 'column',
        gap: '6px',
    },

    title: {
        fontSize: '22px',
        fontWeight: 700,
        color: '#111827',
    },

    sub: {
        fontSize: '13px',
        color: '#6B7280',
    },

    tabBar: {
        display: 'flex',
        gap: '20px',
        borderBottom: '1px solid #E2E8F0',
    },

    tab: {
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        padding: '12px 2px',
        background: 'transparent',
        border: 'none',
        borderBottom: '2px solid transparent',
        color: '#64748B',
        cursor: 'pointer',
        fontSize: '14px',
        fontWeight: 600,
    },

    tabActive: {
        color: '#2563EB',
        borderBottomColor: '#2563EB',
    },

    badge: {
        background: '#DBEAFE',
        color: '#2563EB',
        padding: '2px 8px',
        borderRadius: '999px',
        fontSize: '11px',
        fontWeight: 700,
    },

    filterBar: {
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'flex-end',
        gap: '16px',
        padding: '18px',
        background: '#FFFFFF',
        border: '1px solid #E2E8F0',
        borderRadius: '14px',
        boxShadow: '0 1px 3px rgba(15,23,42,0.08)',
    },

    filterGroup: {
        display: 'flex',
        flexDirection: 'column',
        gap: '6px',
    },

    filterLabel: {
        fontSize: '11px',
        fontWeight: 600,
        color: '#64748B',
        letterSpacing: '.08em',
    },

    dateInput: {
        padding: '10px 12px',
        borderRadius: '8px',
        border: '1px solid #CBD5E1',
        background: '#FFFFFF',
        color: '#111827',
        fontSize: '13px',
        outline: 'none',
    },

    selectInput: {
        minWidth: '170px',
        padding: '10px 12px',
        borderRadius: '8px',
        border: '1px solid #CBD5E1',
        background: '#FFFFFF',
        color: '#111827',
        fontSize: '13px',
        outline: 'none',
        appearance: 'none',
        WebkitAppearance: 'none',
        MozAppearance: 'none',
    },

    filterActions: {
        marginLeft: 'auto',
        display: 'flex',
        gap: '10px',
        alignItems: 'flex-end',
    },

    btn: {
        padding: '10px 16px',
        borderRadius: '8px',
        fontSize: '13px',
        fontWeight: 600,
        cursor: 'pointer',
    },

    exportBtn: {
        display: 'flex',
        alignItems: 'center',
        gap: '6px',
    },

    btnPrimary: {
        background: '#2563EB',
        color: '#FFFFFF',
        border: '1px solid #2563EB',
    },

    btnGhost: {
        background: '#FFFFFF',
        color: '#475569',
        border: '1px solid #CBD5E1',
    },

    btnExport: {
        background: '#EFF6FF',
        color: '#2563EB',
        border: '1px solid #BFDBFE',
    },

    btnDisabled: {
        background: '#F1F5F9',
        color: '#94A3B8',
        border: '1px solid #E2E8F0',
        cursor: 'not-allowed',
    },

    wrapper: {
        background: '#FFFFFF',
        border: '1px solid #E2E8F0',
        borderRadius: '14px',
        overflow: 'hidden',
        boxShadow: '0 1px 3px rgba(15,23,42,0.08)',
    },

    tableHeader: {
        display: 'grid',
        gridTemplateColumns: GRID,
        padding: '14px 18px',
        background: '#F8FAFC',
        borderBottom: '1px solid #E2E8F0',
    },

    tableBody: {
        maxHeight: '560px',
        overflowY: 'auto',
    },

    th: {
        fontSize: '11px',
        fontWeight: 700,
        color: '#64748B',
        textTransform: 'uppercase',
        letterSpacing: '.06em',
    },

    row: {
        display: 'grid',
        gridTemplateColumns: GRID,
        padding: '14px 18px',
        borderBottom: '1px solid #F1F5F9',
        alignItems: 'center',
    },

    td: {
        fontSize: '13px',
        color: '#475569',
    },

    mono: {
        fontFamily: 'monospace',
    },

    typePill: {
        padding: '4px 10px',
        borderRadius: '999px',
        fontSize: '10px',
        fontWeight: 700,
    },

    empty: {
        padding: '50px',
        textAlign: 'center',
        color: '#94A3B8',
        fontSize: '14px',
    },

    gsHint: {
        padding: '14px 18px',
        background: '#F8FAFC',
        borderBottom: '1px solid #E2E8F0',
        color: '#64748B',
        fontSize: '12px',
    },
}

const gsStyles = {
    row: {
        display: 'flex',
        alignItems: 'center',
        gap: '18px',
        padding: '16px 18px',
        borderBottom: '1px solid #F1F5F9',
        cursor: 'pointer',
        background: '#FFFFFF',
    },

    meta: {
        display: 'flex',
        flexDirection: 'column',
        gap: '4px',
        minWidth: '170px',
    },

    deviceId: {
        fontSize: '14px',
        fontWeight: 700,
        color: '#111827',
        fontFamily: 'monospace',
    },

    type: {
        fontSize: '11px',
        fontWeight: 700,
        color: '#2563EB',
        letterSpacing: '.08em',
    },

    zone: {
        fontSize: '12px',
        color: '#64748B',
    },

    ts: {
        fontSize: '11px',
        color: '#94A3B8',
    },

    readings: {
        display: 'flex',
        flexWrap: 'wrap',
        gap: '10px',
        flex: 1,
    },

    chip: {
        display: 'flex',
        flexDirection: 'column',
        gap: '4px',
        alignItems: 'center',
        padding: '8px 12px',
        background: '#F8FAFC',
        border: '1px solid #E2E8F0',
        borderRadius: '8px',
        minWidth: '90px',
    },

    chipLabel: {
        fontSize: '10px',
        color: '#64748B',
        fontWeight: 600,
    },

    chipValue: {
        fontSize: '15px',
        fontWeight: 700,
        color: '#111827',
        fontFamily: 'monospace',
    },

    noReadings: {
        color: '#94A3B8',
        fontSize: '13px',
    },

    arrow: {
        color: '#94A3B8',
        display: 'flex',
        alignItems: 'center',
    },
}