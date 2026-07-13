import DeviceRegistry from '../components/DeviceRegistry'

export default function DevicesPage({ subscribeToDevice }) {
    return (
        <div style={styles.page}>
            <div style={styles.header}>
                <span style={styles.title}>Devices</span>
                <span style={styles.sub}>All registered wearables and sensors</span>
            </div>
            <DeviceRegistry subscribeToDevice={subscribeToDevice} />
        </div>
    )
}

const styles = {
    page: { display: 'flex', flexDirection: 'column', gap: '14px' },
    header: { display: 'flex', flexDirection: 'column', gap: '3px' },
    title: { fontSize: '17px', fontWeight: 700, color: '#f1f5f9' },
    sub:   { fontSize: '12px', color: '#475569' },
}
