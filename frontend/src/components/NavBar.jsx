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
            {/* Brand */}
            <div style={styles.brand}>
                <div style={styles.brandIconWrap}>
                    <span style={styles.brandIcon}>⬡</span>
                </div>
                <div style={styles.brandText}>
                    <span style={styles.brandName}>PULSE</span>
                    <span style={styles.brandSub}>by Sarvaksh</span>
                </div>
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
        height: '56px',
        padding: '0 28px',
        background: '#0d1225',
        borderBottom: '1px solid #1a2035',
        position: 'sticky',
        top: 0,
        zIndex: 100,
        boxShadow: '0 1px 0 #1a2035, 0 4px 24px rgba(0,0,0,0.4)',
    },
    brand: {
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
        marginRight: '8px',
        flexShrink: 0,
    },
    brandIconWrap: {
        width: '32px',
        height: '32px',
        borderRadius: '8px',
        background: 'linear-gradient(135deg, #00d4aa22, #00d4aa44)',
        border: '1px solid #00d4aa55',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
    },
    brandIcon: {
        fontSize: '16px',
        color: '#00d4aa',
        lineHeight: 1,
    },
    brandText: {
        display: 'flex',
        flexDirection: 'column',
        gap: '1px',
    },
    brandName: {
        fontSize: '14px',
        fontWeight: 700,
        letterSpacing: '0.14em',
        color: '#f1f5f9',
        lineHeight: 1,
    },
    brandSub: {
        fontSize: '9px',
        color: '#00d4aa99',
        letterSpacing: '0.1em',
        textTransform: 'uppercase',
        lineHeight: 1,
    },
    divider: {
        width: '1px',
        height: '24px',
        background: '#1a2035',
        margin: '0 20px',
        flexShrink: 0,
    },
    links: {
        display: 'flex',
        alignItems: 'center',
        gap: '2px',
        flex: 1,
    },
    link: {
        padding: '6px 14px',
        fontSize: '13px',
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
        minWidth: '18px',
        height: '18px',
        padding: '0 5px',
        fontSize: '10px',
        fontWeight: 700,
        color: '#fff',
        background: '#ef4444',
        borderRadius: '9px',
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