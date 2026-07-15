import { useMemo } from 'react'
import { Check } from 'lucide-react'
import useAlertStore from '../store/alertStore'

const SEVERITY_STYLES = {
    CRITICAL: { color: '#ef4444', bg: '#ef444408', border: '#ef444430', pill: '#ef444420', label: 'CRITICAL' },
    WARNING:  { color: '#f97316', bg: '#f9731608', border: '#f9731630', pill: '#f9731620', label: 'WARNING'  },
    INFO:     { color: '#00d4aa', bg: '#00d4aa08', border: '#00d4aa30', pill: '#00d4aa20', label: 'INFO'     },
}

function timeAgo(ts) {
    const diff = Math.floor((Date.now() - new Date(ts)) / 1000)
    if (diff < 60)   return `${diff}s ago`
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`
    return `${Math.floor(diff / 3600)}h ago`
}

// alertsProp / onAckProp optional — Overview uses store directly, AlertsPage passes filtered list
export default function AlertFeed({ alerts: alertsProp, onAck: onAckProp, title = 'Active Alerts' }) {
    const storeAlerts  = useAlertStore((s) => s.alerts)
    const storeAck     = useAlertStore((s) => s.ackAlert)
    const loading      = useAlertStore((s) => s.loading)

    const alerts = alertsProp ?? storeAlerts
    const ackAlert = onAckProp ?? storeAck

    return (
        <div style={styles.wrapper}>
            <div style={styles.header}>
                <span style={styles.title}>{title.toUpperCase()}</span>
                {alerts.length > 0 && (
                    <span style={styles.count}>{alerts.length}</span>
                )}
            </div>

            <div style={styles.list}>
                {loading && !alertsProp && <div style={styles.empty}>Loading...</div>}
                {!loading && alerts.length === 0 && (
                    <div style={styles.empty}>
                        <Check size={18} strokeWidth={2} style={{ color: '#00d4aa44' }} />
                        <span>All clear</span>
                    </div>
                )}
                {alerts.map((alert) => {
                    const sev = SEVERITY_STYLES[alert.severity] ?? SEVERITY_STYLES.INFO
                    return (
                        <div key={alert.id} style={{
                            ...styles.row,
                            background: sev.bg,
                            borderLeft: `3px solid ${sev.color}`,
                            borderBottom: `1px solid ${sev.border}`,
                        }}>
                            <div style={styles.rowTop}>
                                <span style={{
                                    ...styles.pill,
                                    color: sev.color,
                                    background: sev.pill,
                                    border: `1px solid ${sev.border}`,
                                }}>
                                    {sev.label}
                                </span>
                                <span style={styles.deviceId}>{alert.deviceId}</span>
                                {alert.zone && (
                                    <span style={styles.zone}>{alert.zone}</span>
                                )}
                                <span style={styles.time}>
                                    {alert.timestamp ? timeAgo(alert.timestamp) : ''}
                                </span>
                            </div>
                            <div style={styles.rowBottom}>
                                <span style={styles.message}>{alert.message}</span>
                                {onAckProp !== null && (
                                    <button style={styles.ackBtn} onClick={() => ackAlert(alert.id)}>
                                        ACK
                                    </button>
                                )}
                            </div>
                        </div>
                    )
                })}
            </div>
        </div>
    )
}

const styles = {
    wrapper: {
        background: '#0d1225',
        border: '1px solid #1a2035',
        borderRadius: '8px',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
    },
    header: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '11px 16px',
        borderBottom: '1px solid #1a2035',
        flexShrink: 0,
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
        fontWeight: 700,
        color: '#ef4444',
        background: '#ef444415',
        border: '1px solid #ef444430',
        borderRadius: '12px',
        padding: '1px 9px',
        fontVariantNumeric: 'tabular-nums',
    },
    list: {
        overflowY: 'auto',
        flex: 1,
        minHeight: 0,
        display: 'flex',
        flexDirection: 'column',
    },
    empty: {
        padding: '32px',
        textAlign: 'center',
        fontSize: '12px',
        color: '#334155',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '8px',
    },
    row: {
        padding: '10px 14px',
        display: 'flex',
        flexDirection: 'column',
        gap: '7px',
    },
    rowTop: {
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        flexWrap: 'wrap',
    },
    rowBottom: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '8px',
    },
    pill: {
        fontSize: '10px',
        fontWeight: 700,
        letterSpacing: '0.06em',
        borderRadius: '20px',
        padding: '2px 8px',
        flexShrink: 0,
    },
    deviceId: {
        fontSize: '12px',
        fontWeight: 600,
        color: '#94a3b8',
        fontFamily: 'monospace',
    },
    zone: {
        fontSize: '10px',
        color: '#475569',
        background: '#ffffff08',
        border: '1px solid #1a2035',
        borderRadius: '4px',
        padding: '1px 6px',
        fontFamily: 'monospace',
    },
    time: {
        fontSize: '10px',
        color: '#334155',
        marginLeft: 'auto',
        fontFamily: 'monospace',
    },
    message: {
        fontSize: '12px',
        color: '#94a3b8',
        flex: 1,
        lineHeight: 1.5,
    },
    ackBtn: {
        background: 'none',
        border: '1px solid #1a2035',
        color: '#475569',
        fontSize: '10px',
        fontWeight: 700,
        letterSpacing: '0.08em',
        cursor: 'pointer',
        padding: '4px 10px',
        borderRadius: '6px',
        flexShrink: 0,
    },
}