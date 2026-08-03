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
                        background: showThresholds ? '#DBEAFE' : '#F8FAFC',
                        border: `1px solid ${showThresholds ? '#93C5FD' : '#E2E8F0'}`,
                        color: showThresholds ? '#2563EB' : '#475569',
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
                                background: '#FFFFFF',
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
                            color: tab === t ? '#2563EB' : '#6B7280',
                            borderBottom: tab === t ? '2px solid #2563EB' : '2px solid transparent',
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
        gap: '22px',
        height: '100%',
    },

    header: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
    },

    title: {
        display: 'block',
        fontSize: '22px',
        fontWeight: 700,
        color: '#111827',
        lineHeight: 1.2,
    },

    sub: {
        display: 'block',
        marginTop: '6px',
        fontSize: '13px',
        color: '#6B7280',
    },

    thresholdBtn: {
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        background: '#FFFFFF',
        border: '1px solid #E2E8F0',
        color: '#475569',
        padding: '10px 16px',
        borderRadius: '10px',
        cursor: 'pointer',
        fontSize: '13px',
        fontWeight: 600,
        boxShadow: '0 1px 3px rgba(15,23,42,0.08)',
        transition: 'all .2s ease',
        flexShrink: 0,
    },

    statsRow: {
        display: 'flex',
        alignItems: 'stretch',
        gap: '12px',
    },

    statCard: {
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        minWidth: '95px',
        background: '#FFFFFF',
        borderRadius: '12px',
        padding: '14px 18px',
        boxShadow: '0 1px 3px rgba(15,23,42,0.08)',
        transition: 'all .2s ease',
        userSelect: 'none',
    },

    statCount: {
        fontSize: '34px',
        fontWeight: 700,
        lineHeight: 1,
        fontVariantNumeric: 'tabular-nums',
    },

    statLabel: {
        marginTop: '6px',
        fontSize: '11px',
        fontWeight: 700,
        letterSpacing: '.08em',
    },

    ackAllBtn: {
        marginLeft: 'auto',
        background: '#FFFFFF',
        border: '1px solid #2563EB',
        color: '#2563EB',
        padding: '0 18px',
        borderRadius: '10px',
        fontSize: '13px',
        fontWeight: 700,
        cursor: 'pointer',
        boxShadow: '0 1px 3px rgba(15,23,42,0.08)',
        transition: 'all .2s ease',
        fontVariantNumeric: 'tabular-nums',
    },

    filterBar: {
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
        padding: '16px',
        background: '#FFFFFF',
        border: '1px solid #E2E8F0',
        borderRadius: '12px',
        boxShadow: '0 1px 3px rgba(15,23,42,0.08)',
    },

    select: {
        background: '#FFFFFF',
        color: '#111827',
        border: '1px solid #CBD5E1',
        borderRadius: '8px',
        padding: '10px 12px',
        fontSize: '13px',
        outline: 'none',
        cursor: 'pointer',
        minWidth: '140px',
    },

    searchInput: {
        flex: 1,
        maxWidth: '260px',
        background: '#FFFFFF',
        color: '#111827',
        border: '1px solid #CBD5E1',
        borderRadius: '8px',
        padding: '10px 12px',
        fontSize: '13px',
        outline: 'none',
    },

    clearBtn: {
        background: '#FFFFFF',
        border: '1px solid #CBD5E1',
        color: '#475569',
        padding: '10px 14px',
        borderRadius: '8px',
        cursor: 'pointer',
        fontSize: '13px',
        fontWeight: 600,
    },

    tabs: {
        display: 'flex',
        alignItems: 'center',
        gap: '20px',
        borderBottom: '1px solid #E2E8F0',
    },

    tab: {
        background: 'transparent',
        border: 'none',
        padding: '12px 2px',
        cursor: 'pointer',
        fontSize: '14px',
        fontWeight: 600,
        transition: 'all .2s ease',
    },

    feedWrapper: {
        flex: 1,
        minHeight: 0,
        background: '#FFFFFF',
        border: '1px solid #E2E8F0',
        borderRadius: '14px',
        overflow: 'hidden',
        boxShadow: '0 1px 3px rgba(15,23,42,0.08)',
    },

    loading: {
        padding: '50px',
        textAlign: 'center',
        color: '#6B7280',
        fontSize: '14px',
    },
}