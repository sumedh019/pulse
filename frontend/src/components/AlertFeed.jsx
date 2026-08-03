import { Check } from 'lucide-react'
import useAlertStore from '../store/alertStore'

const SEVERITY_STYLES = {
    CRITICAL: {
        color: '#DC2626',
        bg: '#FEE2E2',
        border: '#FCA5A5',
        pill: '#FECACA',
        label: 'CRITICAL',
    },
    WARNING: {
        color: '#D97706',
        bg: '#FEF3C7',
        border: '#FCD34D',
        pill: '#FDE68A',
        label: 'WARNING',
    },
    INFO: {
        color: '#2563EB',
        bg: '#DBEAFE',
        border: '#93C5FD',
        pill: '#BFDBFE',
        label: 'INFO',
    },
}

function timeAgo(ts) {
    const diff = Math.floor((Date.now() - new Date(ts)) / 1000)

    if (diff < 60) return `${diff}s ago`
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`

    return `${Math.floor(diff / 3600)}h ago`
}

export default function AlertFeed({
    alerts: alertsProp,
    onAck: onAckProp,
    title = 'Active Alerts',
}) {
    const storeAlerts = useAlertStore((s) => s.alerts)
    const storeAck = useAlertStore((s) => s.ackAlert)
    const loading = useAlertStore((s) => s.loading)

    const alerts = alertsProp ?? storeAlerts
    const ackAlert = onAckProp ?? storeAck

    return (
        <div style={styles.wrapper}>
            <div style={styles.header}>
                <span style={styles.title}>
                    {title.toUpperCase()}
                </span>

                {alerts.length > 0 && (
                    <span style={styles.count}>
                        {alerts.length}
                    </span>
                )}
            </div>

            <div style={styles.list}>
                {loading && !alertsProp && (
                    <div style={styles.empty}>
                        Loading...
                    </div>
                )}

                {!loading && alerts.length === 0 && (
                    <div style={styles.empty}>
                        <Check
                            size={22}
                            strokeWidth={2}
                            style={{ color: '#10B981' }}
                        />
                        <span>All clear</span>
                    </div>
                )}

                {alerts.map((alert) => {
                    const sev =
                        SEVERITY_STYLES[alert.severity] ??
                        SEVERITY_STYLES.INFO

                    return (
                        <div
                            key={alert.id}
                            style={{
                                ...styles.row,
                                background: sev.bg,
                                borderLeft: `5px solid ${sev.color}`,
                                borderBottom: `1px solid ${sev.border}`,
                            }}
                        >
                            <div style={styles.rowTop}>
                                <span
                                    style={{
                                        ...styles.pill,
                                        color: sev.color,
                                        background: sev.pill,
                                        border: `1px solid ${sev.border}`,
                                    }}
                                >
                                    {sev.label}
                                </span>

                                <span style={styles.deviceId}>
                                    {alert.deviceId}
                                </span>

                                {alert.zone && (
                                    <span style={styles.zone}>
                                        {alert.zone}
                                    </span>
                                )}

                                <span style={styles.time}>
                                    {alert.timestamp
                                        ? timeAgo(alert.timestamp)
                                        : ''}
                                </span>
                            </div>

                            <div style={styles.rowBottom}>
                                <span style={styles.message}>
                                    {alert.message}
                                </span>

                                {onAckProp !== null && (
                                    <button
                                        style={styles.ackBtn}
                                        onClick={() => ackAlert(alert.id)}
                                    >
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
        background: '#FFFFFF',
        border: '1px solid #E5E7EB',
        borderRadius: '12px',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        boxShadow: '0 2px 6px rgba(0,0,0,0.08)',
    },

    header: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '18px 20px',
        borderBottom: '1px solid #E5E7EB',
        background: '#F9FAFB',
        flexShrink: 0,
    },

    title: {
        fontSize: '14px',
        fontWeight: 600,
        color: '#1F2937',
        letterSpacing: '0.05em',
        textTransform: 'uppercase',
    },

    count: {
        minWidth: '28px',
        height: '28px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: '12px',
        fontWeight: 700,
        color: '#DC2626',
        background: '#FEE2E2',
        border: '1px solid #FCA5A5',
        borderRadius: '999px',
    },

    list: {
        overflowY: 'auto',
        flex: 1,
        minHeight: 0,
        display: 'flex',
        flexDirection: 'column',
    },

    empty: {
        padding: '48px',
        textAlign: 'center',
        fontSize: '14px',
        color: '#6B7280',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '12px',
    },

    row: {
        padding: '18px 20px',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
        transition: 'background 0.2s ease',
    },

    rowTop: {
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
        flexWrap: 'wrap',
    },

    rowBottom: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '12px',
    },

    pill: {
        fontSize: '11px',
        fontWeight: 700,
        letterSpacing: '0.05em',
        borderRadius: '999px',
        padding: '4px 10px',
    },

    deviceId: {
        fontSize: '13px',
        fontWeight: 600,
        color: '#374151',
        fontFamily: 'monospace',
    },

    zone: {
        fontSize: '11px',
        color: '#374151',
        background: '#F3F4F6',
        border: '1px solid #D1D5DB',
        borderRadius: '6px',
        padding: '3px 8px',
        fontFamily: 'monospace',
    },

    time: {
        fontSize: '11px',
        color: '#6B7280',
        marginLeft: 'auto',
        fontFamily: 'monospace',
    },

    message: {
        fontSize: '14px',
        color: '#111827',
        flex: 1,
        lineHeight: 1.6,
    },

    ackBtn: {
        background: '#2563EB',
        color: '#FFFFFF',
        border: 'none',
        borderRadius: '8px',
        padding: '8px 14px',
        fontSize: '12px',
        fontWeight: 600,
        cursor: 'pointer',
        transition: 'background 0.2s ease',
        flexShrink: 0,
    },
}