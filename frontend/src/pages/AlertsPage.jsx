import { useEffect, useState, useMemo } from 'react'
import { SlidersHorizontal } from 'lucide-react'
import useAlertStore from '../store/alertStore'
import AlertFeed from '../components/AlertFeed'
import ThresholdPanel from '../components/ThresholdPanel'

const SEVERITIES = ['ALL', 'CRITICAL', 'WARNING', 'INFO']

const SEV_COLORS = {
    CRITICAL: { color: '#ef4444', bg: '#ef444415', border: '#ef444430' },
    WARNING:  { color: '#f97316', bg: '#f9731615', border: '#f9731630' },
    INFO:     { color: '#00d4aa', bg: '#00d4aa15', border: '#00d4aa30' },
}

export default function AlertsPage() {
    const alerts         = useAlertStore((s) => s.alerts)
    const allAlerts      = useAlertStore((s) => s.allAlerts)
    const fetchAlerts    = useAlertStore((s) => s.fetchAlerts)
    const fetchAllAlerts = useAlertStore((s) => s.fetchAllAlerts)
    const ackAlert       = useAlertStore((s) => s.ackAlert)
    const ackAll         = useAlertStore((s) => s.ackAll)
    const historyLoading = useAlertStore((s) => s.historyLoading)

    const [tab, setTab]               = useState('active')   // 'active' | 'history'
    const [sevFilter, setSevFilter]   = useState('ALL')
    const [zoneFilter, setZoneFilter] = useState('ALL')
    const [search, setSearch]         = useState('')
    const [showThresholds, setShowThresholds] = useState(false)

    useEffect(() => { fetchAlerts() }, [])
    useEffect(() => {
        if (tab === 'history') fetchAllAlerts()
    }, [tab])

    const counts = useMemo(() => ({
        CRITICAL: alerts.filter((a) => a.severity === 'CRITICAL').length,
        WARNING:  alerts.filter((a) => a.severity === 'WARNING').length,
        INFO:     alerts.filter((a) => a.severity === 'INFO').length,
    }), [alerts])

    const zones = useMemo(() => {
        const src = tab === 'active' ? alerts : allAlerts
        const set = new Set(src.map((a) => a.zone).filter(Boolean))
        return ['ALL', ...set]
    }, [alerts, allAlerts, tab])

    const filtered = useMemo(() => {
        const src = tab === 'active' ? alerts : allAlerts.filter((a) => a.acknowledged)
        return src.filter((a) => {
            if (sevFilter !== 'ALL' && a.severity !== sevFilter) return false
            if (zoneFilter !== 'ALL' && a.zone !== zoneFilter) return false
            if (search && !a.deviceId?.toLowerCase().includes(search.toLowerCase())) return false
            return true
        })
    }, [tab, alerts, allAlerts, sevFilter, zoneFilter, search])

    return (
        <div style={styles.page}>
            {/* Page header */}
            <div style={styles.header}>
                <div>
                    <span style={styles.title}>Alerts</span>
                    <span style={styles.sub}>Unacknowledged alerts — newest first</span>
                </div>
                <button
                    style={{
                        ...styles.thresholdBtn,
                        background: showThresholds ? '#6366f122' : '#6366f110',
                        border: `1px solid ${showThresholds ? '#6366f155' : '#6366f130'}`,
                        color: showThresholds ? '#818cf8' : '#6366f1',
                    }}
                    onClick={() => setShowThresholds((v) => !v)}
                >
                    <SlidersHorizontal size={13} strokeWidth={2.2} />
                    Thresholds
                </button>
            </div>

            {/* Stats row */}
            <div style={styles.statsRow}>
                {['CRITICAL', 'WARNING', 'INFO'].map((sev) => {
                    const s = SEV_COLORS[sev]
                    return (
                        <div
                            key={sev}
                            style={{
                                ...styles.statCard,
                                background: s.bg,
                                border: `1px solid ${s.border}`,
                                cursor: 'pointer',
                                outline: sevFilter === sev ? `1px solid ${s.color}` : 'none',
                            }}
                            onClick={() => setSevFilter(sevFilter === sev ? 'ALL' : sev)}
                        >
                            <span style={{ ...styles.statCount, color: s.color }}>{counts[sev]}</span>
                            <span style={{ ...styles.statLabel, color: s.color }}>{sev}</span>
                        </div>
                    )
                })}
                <button
                    style={styles.ackAllBtn}
                    onClick={ackAll}
                    disabled={alerts.length === 0}
                >
                    ACK ALL ({alerts.length})
                </button>
            </div>

            {/* Filter bar */}
            <div style={styles.filterBar}>
                <select
                    style={styles.select}
                    value={sevFilter}
                    onChange={(e) => setSevFilter(e.target.value)}
                >
                    {SEVERITIES.map((s) => (
                        <option key={s} value={s}>{s === 'ALL' ? 'All severities' : s}</option>
                    ))}
                </select>

                <select
                    style={styles.select}
                    value={zoneFilter}
                    onChange={(e) => setZoneFilter(e.target.value)}
                >
                    {zones.map((z) => (
                        <option key={z} value={z}>{z === 'ALL' ? 'All zones' : z}</option>
                    ))}
                </select>

                <input
                    style={styles.searchInput}
                    type="text"
                    placeholder="Search device ID..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                />

                {(sevFilter !== 'ALL' || zoneFilter !== 'ALL' || search) && (
                    <button
                        style={styles.clearBtn}
                        onClick={() => { setSevFilter('ALL'); setZoneFilter('ALL'); setSearch('') }}
                    >
                        Clear
                    </button>
                )}
            </div>

            {/* Tabs */}
            <div style={styles.tabs}>
                {['active', 'history'].map((t) => (
                    <button
                        key={t}
                        style={{
                            ...styles.tab,
                            color: tab === t ? '#00d4aa' : '#475569',
                            borderBottom: tab === t ? '2px solid #00d4aa' : '2px solid transparent',
                        }}
                        onClick={() => setTab(t)}
                    >
                        {t === 'active' ? 'Active' : 'History'}
                    </button>
                ))}
            </div>

            {/* Feed */}
            <div style={styles.feedWrapper}>
                {tab === 'history' && historyLoading ? (
                    <div style={styles.loading}>Loading history...</div>
                ) : (
                    <AlertFeed
                        alerts={filtered}
                        onAck={tab === 'active' ? ackAlert : null}
                        title={tab === 'active' ? 'Active Alerts' : 'Alert History'}
                    />
                )}
            </div>

            {/* Threshold panel (slide-in) */}
            {showThresholds && (
                <ThresholdPanel onClose={() => setShowThresholds(false)} />
            )}
        </div>
    )
}

const styles = {
    page: {
        display: 'flex',
        flexDirection: 'column',
        gap: '14px',
        height: '100%',
    },
    header: {
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'space-between',
    },
    title: {
        display: 'block',
        fontSize: '17px',
        fontWeight: 700,
        color: '#f1f5f9',
    },
    sub: {
        display: 'block',
        fontSize: '12px',
        color: '#475569',
        marginTop: '3px',
    },
    thresholdBtn: {
        display: 'flex',
        alignItems: 'center',
        gap: '7px',
        fontSize: '12px',
        fontWeight: 600,
        cursor: 'pointer',
        padding: '7px 14px',
        borderRadius: '7px',
        letterSpacing: '0.02em',
        transition: 'all 0.15s',
        flexShrink: 0,
        marginTop: '2px',
    },
    statsRow: {
        display: 'flex',
        gap: '10px',
        alignItems: 'center',
    },
    statCard: {
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        padding: '9px 20px',
        borderRadius: '8px',
        gap: '2px',
        userSelect: 'none',
    },
    statCount: {
        fontSize: '22px',
        fontWeight: 700,
        lineHeight: 1,
        fontVariantNumeric: 'tabular-nums',
    },
    statLabel: {
        fontSize: '10px',
        fontWeight: 700,
        letterSpacing: '0.08em',
    },
    ackAllBtn: {
        marginLeft: 'auto',
        background: 'none',
        border: '1px solid #1a2035',
        color: '#475569',
        fontSize: '11px',
        fontWeight: 700,
        letterSpacing: '0.06em',
        cursor: 'pointer',
        padding: '7px 14px',
        borderRadius: '7px',
        fontVariantNumeric: 'tabular-nums',
    },
    filterBar: {
        display: 'flex',
        gap: '8px',
        alignItems: 'center',
    },
    select: {
        background: '#0d1225',
        border: '1px solid #1a2035',
        color: '#94a3b8',
        fontSize: '12px',
        padding: '6px 10px',
        borderRadius: '7px',
        cursor: 'pointer',
        outline: 'none',
    },
    searchInput: {
        background: '#0d1225',
        border: '1px solid #1a2035',
        color: '#94a3b8',
        fontSize: '12px',
        padding: '6px 10px',
        borderRadius: '7px',
        outline: 'none',
        flex: 1,
        maxWidth: '220px',
    },
    clearBtn: {
        background: 'none',
        border: '1px solid #1a2035',
        color: '#475569',
        fontSize: '11px',
        cursor: 'pointer',
        padding: '6px 10px',
        borderRadius: '7px',
    },
    tabs: {
        display: 'flex',
        gap: '0',
        borderBottom: '1px solid #1a2035',
    },
    tab: {
        background: 'none',
        border: 'none',
        cursor: 'pointer',
        padding: '8px 16px',
        fontSize: '12.5px',
        fontWeight: 600,
        letterSpacing: '0.03em',
        transition: 'color 0.15s',
    },
    feedWrapper: {
        flex: 1,
        minHeight: 0,
    },
    loading: {
        padding: '32px',
        textAlign: 'center',
        fontSize: '12px',
        color: '#334155',
        fontFamily: 'monospace',
    },
}
