import { NavLink } from 'react-router-dom'
import useAlertStore from '../store/alertStore'

const NAV_ITEMS = [
    { path: '/',        label: 'Overview'  },
    { path: '/map',     label: 'Mine Map'  },
    { path: '/alerts',  label: 'Alerts'    },
    { path: '/devices', label: 'Devices'   },
    { path: '/cameras', label: 'Cameras'   },
    { path: '/logs',    label: 'Data Logs' },
]

export default function NavBar() {
    const criticalCount = useAlertStore((s) => s.getCriticalCount())

    return (
        <nav style={styles.nav}>
            {/* Brand — plain wordmark, no icon box */}
            <div style={styles.brand}>
                <span style={styles.brandName}>PULSE</span>
                <span style={styles.brandSub}>SARVAKSH</span>
            </div>

            <div style={styles.divider} />

            {/* Links */}
            <div style={styles.links}>
                {NAV_ITEMS.map(({ path, label }) => (
                    <NavLink
                        key={path}
                        to={path}
                        end={path === '/'}
                        style={({ isActive }) => ({
                            ...styles.link,
                            ...(isActive ? styles.linkActive : {})
                        })}
                    >
                        {label === 'Alerts' && criticalCount > 0 ? (
                            <span style={styles.alertLinkWrap}>
                                Alerts
                                <span style={styles.badge}>{criticalCount}</span>
                            </span>
                        ) : label}
                    </NavLink>
                ))}
            </div>

            {/* Status indicator */}
            <div style={styles.statusWrap}>
                <span style={styles.statusDot} />
                <span style={styles.statusText}>LIVE</span>
            </div>
        </nav>
    )
}

const styles = {
    nav: {
        display: 'flex',
        alignItems: 'center',
        gap: '0px',
        height: '48px',
        padding: '0 24px',
        background: '#0d1225',
        borderBottom: '1px solid #1a2035',
        position: 'sticky',
        top: 0,
        zIndex: 100,
    },
    brand: {
        display: 'flex',
        alignItems: 'baseline',
        gap: '8px',
        marginRight: '4px',
        flexShrink: 0,
    },
    brandName: {
        fontSize: '14px',
        fontWeight: 800,
        letterSpacing: '0.18em',
        color: '#f1f5f9',
        lineHeight: 1,
    },
    brandSub: {
        fontSize: '9px',
        fontWeight: 600,
        color: '#475569',
        letterSpacing: '0.14em',
        lineHeight: 1,
    },
    divider: {
        width: '1px',
        height: '20px',
        background: '#1a2035',
        margin: '0 18px',
        flexShrink: 0,
    },
    links: {
        display: 'flex',
        alignItems: 'center',
        gap: '2px',
        flex: 1,
    },
    link: {
        padding: '5px 12px',
        fontSize: '12.5px',
        fontWeight: 500,
        color: '#64748b',
        textDecoration: 'none',
        borderRadius: '6px',
        letterSpacing: '0.01em',
        transition: 'color 0.15s, background 0.15s',
    },
    linkActive: {
        color: '#00d4aa',
        background: '#00d4aa12',
    },
    alertLinkWrap: {
        display: 'flex',
        alignItems: 'center',
        gap: '6px',
    },
    badge: {
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        minWidth: '17px',
        height: '17px',
        padding: '0 5px',
        fontSize: '10px',
        fontWeight: 700,
        color: '#fff',
        background: '#ef4444',
        borderRadius: '9px',
        fontVariantNumeric: 'tabular-nums',
    },
    statusWrap: {
        display: 'flex',
        alignItems: 'center',
        gap: '7px',
        marginLeft: 'auto',
        flexShrink: 0,
        padding: '5px 12px',
        borderRadius: '20px',
        background: '#00d4aa0e',
        border: '1px solid #00d4aa22',
    },
    statusDot: {
        width: '7px',
        height: '7px',
        borderRadius: '50%',
        background: '#00d4aa',
        boxShadow: '0 0 8px #00d4aa',
        animation: 'pulse 2s infinite',
    },
    statusText: {
        fontSize: '11px',
        fontWeight: 600,
        letterSpacing: '0.12em',
        color: '#00d4aa',
    },
}
