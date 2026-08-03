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
    page: {
        display: 'flex',
        flexDirection: 'column',
        gap: '14px',
    },

    header: {
        display: 'flex',
        flexDirection: 'column',
        gap: '4px',
        marginBottom: '4px',
    },

    title: {
        fontSize: '22px',
        fontWeight: 700,
        color: '#111827',
        letterSpacing: '-0.02em',
    },

    sub: {
        fontSize: '13px',
        color: '#6B7280',
    },
}
