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
    page:   { display: 'flex', flexDirection: 'column', gap: '16px' },
    header: { display: 'flex', flexDirection: 'column', gap: '4px' },
    title:  { fontSize: '18px', fontWeight: 700, color: '#f1f5f9' },
    sub:    { fontSize: '12px', color: '#475569' },
}
