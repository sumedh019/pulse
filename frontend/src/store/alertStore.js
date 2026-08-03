import { create } from 'zustand'
import { getUnackedAlerts, acknowledgeAlert, getAllAlerts } from '../services/api'

const useAlertStore = create((set, get) => ({
    alerts: [],
    allAlerts: [],
    loading: false,
    historyLoading: false,
    error: null,

    fetchAlerts: async () => {
        set({ loading: true, error: null })
        try {
            const { data } = await getUnackedAlerts()
            set({ alerts: data, loading: false })
        } catch (e) {
            set({ error: e.message, loading: false })
        }
    },

    fetchAllAlerts: async () => {
        set({ historyLoading: true })
        try {
            const { data } = await getAllAlerts()
            set({ allAlerts: data, historyLoading: false })
        } catch (e) {
            set({ historyLoading: false })
        }
    },

    addAlert: (alert) => {
        set((state) => ({
            alerts: [alert, ...state.alerts]
        }))
    },

    ackAlert: async (id) => {
        try {
            await acknowledgeAlert(id)
            set((state) => ({
                alerts: state.alerts.filter((a) => a.id !== id)
            }))
        } catch (e) {
            console.error('[AlertStore] ack failed:', e.message)
        }
    },

    ackAll: async () => {
        const { alerts } = get()
        await Promise.allSettled(alerts.map((a) => acknowledgeAlert(a.id)))
        set({ alerts: [] })
    },

    getCriticalCount: () =>
        get().alerts.filter((a) => a.severity === 'CRITICAL').length,

    hasCriticalForDevice: (deviceId) =>
        get().alerts.some((a) => a.deviceId === deviceId && a.severity === 'CRITICAL'),
}))

export default useAlertStore