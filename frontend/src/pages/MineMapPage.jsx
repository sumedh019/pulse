import { useEffect } from 'react'
import useZoneStore from '../store/zoneStore'
import MineMap from '../components/MineMap.jsx'

export default function MineMapPage({ subscribeToDevice }) {
    const fetchZoneEvents = useZoneStore((s) => s.fetchZoneEvents)

    useEffect(() => {
        fetchZoneEvents()
    }, [])

    return (
        <div style={styles.page}>
            <div style={styles.header}>
                <span style={styles.title}>Mine Map</span>
                <span style={styles.sub}>Real-time personnel locations across all zones</span>
            </div>
            <MineMap subscribeToDevice={subscribeToDevice} />
        </div>
    )
}

const styles = {
    page: {
        display: 'flex',
        flexDirection: 'column',
        gap: '22px',
    },

    header: {
        display: 'flex',
        flexDirection: 'column',
        gap: '6px',
    },

    title: {
        fontSize: '22px',
        fontWeight: 700,
        color: '#111827',
        lineHeight: 1.2,
    },

    sub: {
        fontSize: '13px',
        color: '#6B7280',
    },
}
