import { useEffect, useState } from 'react'
import { Download, ChevronRight, AlertTriangle } from 'lucide-react'
import { getAllDevices, getLatestTelemetry, getTelemetryHistory } from '../services/api'
import useGenericSensorStore from '../store/genericSensorStore'
import GenericSensorPanel from '../components/GenericSensorPanel'

// ── helpers ──────────────────────────────────────────────
function hrColor(v)   { if (!v) return '#94a3b8'; if (v < 40 || v > 120) return '#ef4444'; return '#94a3b8' }
function spo2Color(v) { if (!v) return '#94a3b8'; if (v < 90) return '#f97316'; return '#94a3b8' }
function tempColor(v) { if (!v) return '#94a3b8'; if (v > 39.5) return '#f97316'; return '#94a3b8' }

function toISODate(ts) {
    return new Date(ts).toISOString().slice(0, 10)
}

function exportCSV(rows) {
    const headers = ['deviceId','heartRate','spo2','temperature','hrv','steps','stress','fallAlert','place','timestamp']
    const lines = [
        headers.join(','),
        ...rows.map((t) => headers.map((h) => {
            const v = t[h]
            if (v == null) return ''
            if (typeof v === 'string' && v.includes(',')) return `"${v}"`
            return v
        }).join(','))
    ]
    const blob = new Blob([lines.join('\n')], { type: 'text/csv' })
    const url  = URL.createObjectURL(blob)
    const a    = document.createElement('a')
    a.href     = url
    a.download = `pulse_telemetry_${Date.now()}.csv`
    a.click()
    URL.revokeObjectURL(url)
}

// ── main component ───────────────────────────────────────
export default function DataLogsPage() {
    const [activeTab, setActiveTab]     = useState('telemetry')
    const [allRows, setAllRows]         = useState([])
    const [devices, setDevices]         = useState([])
    const [loading, setLoading]         = useState(true)
    const [openPanel, setOpenPanel]     = useState(null)

    const [fromDate, setFromDate]       = useState('')
    const [toDate, setToDate]           = useState('')
    const [deviceFilter, setDeviceFilter] = useState('all')
    const [rangeMode, setRangeMode]     = useState(false)

    const fetchLatest    = useGenericSensorStore((s) => s.fetchLatest)
    const getAllLatest    = useGenericSensorStore((s) => s.getAllLatest)
    const genericRows    = getAllLatest()

    useEffect(() => {
        async function loadLatest() {
            setLoading(true)
            try {
                const { data: devList } = await getAllDevices()
                setDevices(devList)
                const results = await Promise.all(
                    devList.map((d) =>
                        getLatestTelemetry(d.deviceId).then((r) => r.data).catch(() => null)
                    )
                )
                setAllRows(results.filter(Boolean))
                setRangeMode(false)
            } catch (e) {
                console.error('DataLogsPage load error:', e)
            }
            setLoading(false)
        }
        loadLatest()
        fetchLatest()
    }, [])

    async function applyRange() {
        if (!fromDate || !toDate) return
        setLoading(true)
        try {
            const fromISO = new Date(fromDate).toISOString()
            const toISO   = new Date(toDate + 'T23:59:59Z').toISOString()
            const targets = deviceFilter === 'all' ? devices : devices.filter((d) => d.deviceId === deviceFilter)
            const results = await Promise.all(
                targets.map((d) =>
                    getTelemetryHistory(d.deviceId, fromISO, toISO)
                        .then((r) => r.data)
                        .catch(() => [])
                )
            )
            setAllRows(results.flat())
            setRangeMode(true)
        } catch (e) {
            console.error('Range fetch error:', e)
        }
        setLoading(false)
    }

    function clearRange() {
        setFromDate('')
        setToDate('')
        setDeviceFilter('all')
        setRangeMode(false)
        setLoading(true)
        Promise.all(
            devices.map((d) =>
                getLatestTelemetry(d.deviceId).then((r) => r.data).catch(() => null)
            )
        ).then((results) => {
            setAllRows(results.filter(Boolean))
            setLoading(false)
        })
    }

    const visibleRows = deviceFilter === 'all'
        ? allRows
        : allRows.filter((r) => r.deviceId === deviceFilter)

    return (
        <div style={styles.page}>
            <div style={styles.header}>
                <span style={styles.title}>Data Logs</span>
                <span style={styles.sub}>
                    {rangeMode
                        ? `${visibleRows.length} records in selected range`
                        : 'Latest snapshot per device'}
                </span>
            </div>

            {/* Tab bar */}
            <div style={styles.tabBar}>
                <button
                    style={{ ...styles.tab, ...(activeTab === 'telemetry' ? styles.tabActive : {}) }}
                    onClick={() => setActiveTab('telemetry')}
                >
                    Wearable Telemetry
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

            {/* ── Telemetry tab ── */}
            {activeTab === 'telemetry' && (
                <>
                    {/* Filter bar */}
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

                    {/* Table */}
                    <div style={styles.wrapper}>
                        <div style={styles.tableHeader}>
                            {['Device', 'HR (bpm)', 'SpO₂ (%)', 'Temp (°C)', 'HRV (ms)', 'Steps', 'Stress', 'Fall', 'Zone', 'Timestamp'].map((h) => (
                                <span key={h} style={styles.th}>{h}</span>
                            ))}
                        </div>
                        {loading && <div style={styles.empty}>Loading...</div>}
                        {!loading && visibleRows.length === 0 && (
                            <div style={styles.empty}>No telemetry data available</div>
                        )}
                        {!loading && visibleRows.map((t, i) => (
                            <div key={t.id ?? `${t.deviceId}-${i}`} style={{
                                ...styles.row,
                                background: i % 2 === 0 ? '#0d1117' : '#080c12',
                            }}>
                                <span style={{ ...styles.td, ...styles.mono, color: '#cbd5e1' }}>{t.deviceId}</span>
                                <span style={{ ...styles.td, color: hrColor(t.heartRate) }}>{t.heartRate?.toFixed(1) ?? '—'}</span>
                                <span style={{ ...styles.td, color: spo2Color(t.spo2) }}>{t.spo2?.toFixed(1) ?? '—'}</span>
                                <span style={{ ...styles.td, color: tempColor(t.temperature) }}>{t.temperature?.toFixed(1) ?? '—'}</span>
                                <span style={{ ...styles.td, ...styles.mono }}>{t.hrv?.toFixed(0) ?? '—'}</span>
                                <span style={{ ...styles.td, ...styles.mono }}>{t.steps ?? '—'}</span>
                                <span style={{ ...styles.td, ...styles.mono }}>{t.stress ?? '—'}</span>
                                <span style={{ ...styles.td, color: t.fallAlert ? '#ef4444' : '#334155', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                    {t.fallAlert
                                        ? <><AlertTriangle size={11} strokeWidth={2.2} /> YES</>
                                        : 'NO'}
                                </span>
                                <span style={{ ...styles.td, ...styles.mono, color: '#64748b' }}>{t.place ?? '—'}</span>
                                <span style={{ ...styles.td, ...styles.mono, color: '#334155', fontSize: '10px' }}>
                                    {t.timestamp ? new Date(t.timestamp).toLocaleTimeString() : '—'}
                                </span>
                            </div>
                        ))}
                    </div>
                </>
            )}

            {/* ── Generic sensors tab ── */}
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

// ── Styles ───────────────────────────────────────────────
const styles = {
    page:    { display: 'flex', flexDirection: 'column', gap: '14px' },
    header:  { display: 'flex', flexDirection: 'column', gap: '3px' },
    title:   { fontSize: '17px', fontWeight: 700, color: '#f1f5f9' },
    sub:     { fontSize: '12px', color: '#475569' },
    tabBar:  { display: 'flex', gap: '2px', borderBottom: '1px solid #1e2530' },
    tab: {
        display: 'flex',
        alignItems: 'center',
        gap: '6px',
        padding: '8px 16px',
        background: 'none',
        border: 'none',
        borderBottom: '2px solid transparent',
        color: '#475569',
        fontSize: '12px',
        fontFamily: 'monospace',
        cursor: 'pointer',
        marginBottom: '-1px',
    },
    tabActive: { color: '#f1f5f9', borderBottomColor: '#3b82f6' },
    badge: {
        background: '#1e3a5f',
        color: '#60a5fa',
        fontSize: '10px',
        fontWeight: 700,
        padding: '1px 6px',
        borderRadius: '10px',
        fontFamily: 'monospace',
        fontVariantNumeric: 'tabular-nums',
    },
    filterBar: {
        display: 'flex',
        alignItems: 'flex-end',
        gap: '14px',
        padding: '13px 16px',
        background: '#0d1225',
        border: '1px solid #1a2035',
        borderRadius: '8px',
        flexWrap: 'wrap',
    },
    filterGroup: {
        display: 'flex',
        flexDirection: 'column',
        gap: '5px',
    },
    filterLabel: {
        fontSize: '10px',
        fontWeight: 600,
        color: '#334155',
        letterSpacing: '0.08em',
        fontFamily: 'monospace',
    },
    dateInput: {
        background: '#080d1a',
        border: '1px solid #1a2035',
        borderRadius: '6px',
        color: '#e2e8f0',
        fontSize: '12px',
        padding: '6px 10px',
        fontFamily: 'monospace',
        outline: 'none',
        colorScheme: 'dark',
    },
    selectInput: {
        background: '#080d1a',
        border: '1px solid #1a2035',
        borderRadius: '6px',
        color: '#e2e8f0',
        fontSize: '12px',
        padding: '6px 10px',
        fontFamily: 'monospace',
        outline: 'none',
        colorScheme: 'dark',
        minWidth: '160px',
    },
    filterActions: {
        display: 'flex',
        gap: '8px',
        alignItems: 'flex-end',
        marginLeft: 'auto',
    },
    btn: {
        padding: '6px 14px',
        borderRadius: '6px',
        border: 'none',
        fontSize: '12px',
        fontFamily: 'monospace',
        fontWeight: 600,
        cursor: 'pointer',
        transition: 'opacity 0.15s',
    },
    exportBtn: {
        display: 'flex',
        alignItems: 'center',
        gap: '6px',
    },
    btnPrimary:  { background: '#00d4aa22', color: '#00d4aa', border: '1px solid #00d4aa44' },
    btnGhost:    { background: '#1a203544', color: '#475569', border: '1px solid #1a2035' },
    btnExport:   { background: '#6366f122', color: '#6366f1', border: '1px solid #6366f144' },
    btnDisabled: { background: '#1a2035', color: '#334155', border: '1px solid #1a2035', cursor: 'not-allowed', opacity: 0.5 },
    wrapper: {
        background: '#0d1117',
        border: '1px solid #1e2530',
        borderRadius: '6px',
        overflow: 'hidden',
    },
    tableHeader: {
        display: 'grid',
        gridTemplateColumns: '1.5fr repeat(9, 1fr)',
        padding: '8px 16px',
        borderBottom: '1px solid #1e2530',
        background: '#080c12',
    },
    th:   { fontSize: '10px', fontWeight: 600, color: '#334155', letterSpacing: '0.07em', textTransform: 'uppercase', fontFamily: 'monospace' },
    row:  { display: 'grid', gridTemplateColumns: '1.5fr repeat(9, 1fr)', padding: '8px 16px', borderBottom: '1px solid #0d1520', alignItems: 'center' },
    td:   { fontSize: '12px', color: '#94a3b8', fontVariantNumeric: 'tabular-nums' },
    mono: { fontFamily: 'monospace' },
    empty: { padding: '24px', textAlign: 'center', fontSize: '12px', color: '#334155', fontFamily: 'monospace' },
    gsHint: { padding: '8px 16px', fontSize: '10px', color: '#334155', fontFamily: 'monospace', borderBottom: '1px solid #0d1520', background: '#080c12' },
}

const gsStyles = {
    row: {
        display: 'flex',
        gap: '16px',
        padding: '12px 16px',
        borderBottom: '1px solid #0d1520',
        alignItems: 'center',
        cursor: 'pointer',
        transition: 'background 0.15s',
    },
    meta: { display: 'flex', flexDirection: 'column', gap: '3px', minWidth: '140px' },
    deviceId: { fontSize: '12px', fontWeight: 700, color: '#cbd5e1', fontFamily: 'monospace' },
    type:     { fontSize: '10px', fontWeight: 600, color: '#00d4aa', fontFamily: 'monospace', letterSpacing: '0.08em' },
    zone:     { fontSize: '10px', color: '#475569', fontFamily: 'monospace' },
    ts:       { fontSize: '10px', color: '#334155', fontFamily: 'monospace' },
    readings: { display: 'flex', flexWrap: 'wrap', gap: '8px', flex: 1 },
    chip: {
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '2px',
        padding: '6px 10px',
        background: '#080c12',
        border: '1px solid #1e2530',
        borderRadius: '4px',
        minWidth: '80px',
    },
    chipLabel: { fontSize: '9px', fontWeight: 600, color: '#475569', letterSpacing: '0.08em', fontFamily: 'monospace' },
    chipValue: { fontSize: '14px', fontWeight: 700, color: '#94a3b8', fontFamily: 'monospace', fontVariantNumeric: 'tabular-nums' },
    noReadings: { fontSize: '11px', color: '#334155', fontFamily: 'monospace' },
    arrow: { color: '#334155', paddingLeft: '8px', display: 'flex', alignItems: 'center' },
}
