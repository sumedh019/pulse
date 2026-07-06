import useDeviceStore from '../store/deviceStore'
import useAlertStore from '../store/alertStore'

const STAT_DEFINITIONS = [
    {
        key: 'online',
        label: 'Miners Online',
        selector: (d) => d.getOnlineCount(),
        color: '#00d4aa',
        accent: '#00d4aa',
        icon: '▲',
    },
    {
        key: 'offline',
        label: 'Offline',
        selector: (d) => d.getOfflineCount(),
        color: '#ef4444',
        accent: '#ef4444',
        icon: '▼',
    },
    {
        key: 'critical',
        label: 'Critical Alerts',
        selector: (d, a) => a.getCriticalCount(),
        color: '#f97316',
        accent: '#f97316',
        icon: '⚠',
    },
    {
        key: 'total',
        label: 'Total Devices',
        selector: (d) => d.devices.length,
        color: '#6366f1',
        accent: '#6366f1',
        icon: '◈',
    },
]

export default function StatBar() {
    const deviceStore = useDeviceStore()
    const alertStore  = useAlertStore()

    return (
        <div style={styles.bar}>
            {STAT_DEFINITIONS.map(({ key, label, selector, color, accent, icon }) => {
                const value = selector(deviceStore, alertStore)
                return (
                    <div key={key} style={styles.card}>
                        <div style={{ ...styles.accentBar, background: accent }} />
                        <div style={styles.cardInner}>
                            <div style={{ ...styles.iconWrap, color, background: `${accent}15`, border: `1px solid ${accent}30` }}>
                                <span style={styles.icon}>{icon}</span>
                            </div>
                            <div style={styles.textGroup}>
                                <span style={{ ...styles.value, color }}>{value}</span>
                                <span style={styles.label}>{label}</span>
                            </div>
                        </div>
                    </div>
                )
            })}
        </div>
    )
}

const styles = {
    bar: {
        display: 'flex',
        gap: '12px',
        marginBottom: '24px',
    },
    card: {
        flex: 1,
        background: '#0d1225',
        border: '1px solid #1a2035',
        borderRadius: '10px',
        overflow: 'hidden',
        position: 'relative',
    },
    accentBar: {
        height: '3px',
        width: '100%',
        opacity: 0.8,
    },
    cardInner: {
        display: 'flex',
        alignItems: 'center',
        gap: '14px',
        padding: '14px 18px',
    },
    iconWrap: {
        width: '40px',
        height: '40px',
        borderRadius: '10px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
    },
    icon: {
        fontSize: '16px',
        lineHeight: 1,
    },
    textGroup: {
        display: 'flex',
        flexDirection: 'column',
        gap: '3px',
    },
    value: {
        fontSize: '26px',
        fontWeight: 700,
        lineHeight: 1,
        fontVariantNumeric: 'tabular-nums',
    },
    label: {
        fontSize: '11px',
        fontWeight: 500,
        color: '#475569',
        letterSpacing: '0.05em',
        textTransform: 'uppercase',
    },
}