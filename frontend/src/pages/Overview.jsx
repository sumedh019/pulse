import { useEffect } from 'react'
import useAlertStore from '../store/alertStore'
import useZoneStore from '../store/zoneStore'
import StatBar from '../components/StatBar.jsx'
import MineMap from '../components/MineMap.jsx'
import AlertFeed from '../components/AlertFeed.jsx'
import DeviceRegistry from '../components/DeviceRegistry.jsx'

export default function Overview({ subscribeToDevice }) {
    const fetchAlerts     = useAlertStore((s) => s.fetchAlerts)
    const fetchZoneEvents = useZoneStore((s) => s.fetchZoneEvents)

    useEffect(() => {
        fetchAlerts()
        fetchZoneEvents()
    }, [])

    return (
        <div style={styles.page}>
            <div style={styles.pageHeader}>
                <div>
                    <h1 style={styles.pageTitle}>Operations Overview</h1>
                    <p style={styles.pageSub}>Real-time personnel safety monitoring</p>
                </div>
            </div>
            <StatBar />
            <div style={styles.grid}>
                <div style={styles.mapArea}>
                    <MineMap subscribeToDevice={subscribeToDevice} />
                </div>
                <div style={styles.alertArea}>
                    <AlertFeed />
                </div>
                <div style={styles.deviceArea}>
                    <DeviceRegistry />
                </div>
            </div>
        </div>
    )
}

const styles = {
    page: {
        display: 'flex',
        flexDirection: 'column',
        gap: '14px',
    },
    pageHeader: {
        display: 'flex',
        alignItems: 'flex-end',
        justifyContent: 'space-between',
    },
    pageTitle: {
        fontSize: '18px',
        fontWeight: 700,
        color: '#f1f5f9',
        letterSpacing: '-0.01em',
    },
    pageSub: {
        fontSize: '12.5px',
        color: '#475569',
        marginTop: '2px',
    },
    grid: {
        display: 'grid',
        gridTemplateColumns: '1fr 320px',
        gridTemplateRows: 'auto auto',
        gap: '10px',
    },
    mapArea:    { gridColumn: '1', gridRow: '1' },
    alertArea:  { gridColumn: '2', gridRow: '1 / 3' },
    deviceArea: { gridColumn: '1', gridRow: '2' },
}
