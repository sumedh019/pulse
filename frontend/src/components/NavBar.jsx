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
                <span style={styles.brandName}>SARVAKSH</span>
                {/* <span style={styles.brandSub}></span> */}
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
                        onMouseEnter={(e) => {
                            if (!e.currentTarget.classList.contains('active')) {    
                                e.currentTarget.style.background = '#F3F4F6'
                            }
                        }}
                        onMouseLeave={(e) => {
                            e.currentTarget.style.background = ''
                        }}>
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
        gap: 0,
        height: '64px',
        padding: '0 32px',
        background: '#f0f0ddff',
        borderBottom: '1px solid #E5E7EB',
        position: 'sticky',
        top: 0,
        zIndex: 100,
        boxShadow: '0 2px 6px rgba(0,0,0,0.05)',
    },

    brand: {
        display: 'flex',
        alignItems: 'baseline',
        gap: '8px',
        marginRight: '8px',
        flexShrink: 0,
    },

    brandName: {
        fontSize: '18px',
        fontWeight: 800,
        letterSpacing: '0.14em',
        color: '#111827',
        lineHeight: 1,
    },

    // brandSub: {
    //     fontSize: '10px',
    //     fontWeight: 600,
    //     color: '#6B7280',
    //     letterSpacing: '0.12em',
    //     lineHeight: 1,
    // },

    // divider: {
    //     width: '1px',
    //     height: '28px',
    //     background: '#E5E7EB',
    //     margin: '0 24px',
    //     flexShrink: 0,
    // },

    links: {
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        flex: 1,
    },

    link: {
        padding: '10px 16px',
        fontSize: '14px',
        fontWeight: 500,
        color: '#4B5563',
        textDecoration: 'none',
        borderRadius: '8px',
        transition: 'all 0.2s ease',
    },

    linkActive: {
        background: '#EFF6FF',
        color: '#2563EB',
        fontWeight: 600,
    },

    alertLinkWrap: {
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
    },

    badge: {
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        minWidth: '18px',
        height: '18px',
        padding: '0 6px',
        borderRadius: '999px',
        background: '#EF4444',
        color: '#FFFFFF',
        fontSize: '11px',
        fontWeight: 700,
        fontVariantNumeric: 'tabular-nums',
    },

    statusWrap: {
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        marginLeft: 'auto',
        padding: '8px 14px',
        background: '#ECFDF5',
        border: '1px solid #A7F3D0',
        borderRadius: '999px',
    },

    statusDot: {
        width: '8px',
        height: '8px',
        borderRadius: '50%',
        background: '#10B981',
        animation: 'pulse 2s infinite',
    },

    statusText: {
        fontSize: '12px',
        fontWeight: 700,
        color: '#047857',
        letterSpacing: '0.08em',
    },
}