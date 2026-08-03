import { ArrowUp, ArrowDown, AlertTriangle, Radio } from 'lucide-react'
import useDeviceStore from '../store/deviceStore'
import useAlertStore from '../store/alertStore'

const STAT_DEFINITIONS = [
    {
        key: 'online',
        label: 'Miners Online',
        selector: (d) => d.getOnlineCount(),
        color: '#10B981',
        accent: '#10B981',
        Icon: ArrowUp,
    },
    {
        key: 'offline',
        label: 'Offline',
        selector: (d) => d.getOfflineCount(),
        color: '#9CA3AF',
        accent: '#9CA3AF',
        Icon: ArrowDown,
    },
    {
        key: 'critical',
        label: 'Critical Alerts',
        selector: (d, a) => a.getCriticalCount(),
        color: '#EF4444',
        accent: '#EF4444',
        Icon: AlertTriangle,
    },
    {
        key: 'total',
        label: 'Total Devices',
        selector: (d) => d.devices.length,
        color: '#2563EB',
        accent: '#2563EB',
        Icon: Radio,
    },
]

export default function StatBar() {
    const deviceStore = useDeviceStore()
    const alertStore = useAlertStore()

    return (
        <div style={styles.bar}>
            {STAT_DEFINITIONS.map(({ key, label, selector, color, accent, Icon }) => {
                const value = selector(deviceStore, alertStore)

                return (
                    <div key={key} style={styles.card}>
                        <div
                            style={{
                                ...styles.accentBar,
                                background: accent,
                            }}
                        />

                        <div style={styles.cardInner}>
                            <div
                                style={{
                                    ...styles.iconWrap,
                                    color,
                                    background: `${accent}15`,
                                    border: `1px solid ${accent}30`,
                                }}
                            >
                                <Icon size={18} strokeWidth={2} />
                            </div>

                            <div style={styles.textGroup}>
                                <span
                                    style={{
                                        ...styles.value,
                                        color,
                                    }}
                                >
                                    {value}
                                </span>

                                <span style={styles.label}>
                                    {label}
                                </span>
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
        gap: '20px',
        marginBottom: '24px',
        flexWrap: 'wrap',
    },

    card: {
        flex: 1,
        minWidth: '220px',
        background: '#FFFFFF',
        border: '1px solid #E5E7EB',
        borderRadius: '12px',
        overflow: 'hidden',
        boxShadow: '0 2px 6px rgba(0,0,0,0.08)',
        transition: 'all .2s ease',
    },

    accentBar: {
        height: '4px',
        width: '100%',
    },

    cardInner: {
        display: 'flex',
        alignItems: 'center',
        gap: '16px',
        padding: '20px',
    },

    iconWrap: {
        width: '48px',
        height: '48px',
        borderRadius: '10px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
    },

    textGroup: {
        display: 'flex',
        flexDirection: 'column',
        gap: '4px',
    },

    value: {
        fontSize: '28px',
        fontWeight: 700,
        lineHeight: 1,
        fontVariantNumeric: 'tabular-nums',
    },

    label: {
        fontSize: '13px',
        fontWeight: 600,
        color: '#6B7280',
        letterSpacing: '0.04em',
        textTransform: 'uppercase',
    },
}