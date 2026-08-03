import { create } from 'zustand'
import { getAllDevices } from '../services/api'

const useDeviceStore = create((set, get) => ({
    devices: [],
    loading: false,
    error: null,

    fetchDevices: async () => {
        set({ loading: true, error: null })
        try {
            const { data } = await getAllDevices()
            set({ devices: data, loading: false })
        } catch (e) {
            set({ error: e.message, loading: false })
        }
    },

    upsertDeviceFromTelemetry: (telemetry) => {
        set((state) => {
            const exists = state.devices.find((d) => d.deviceId === telemetry.deviceId)
            if (!exists) {
                return {
                    devices: [
                        ...state.devices,
                        {
                            deviceId: telemetry.deviceId,
                            status: 'online',
                            currentZone: telemetry.place,
                            lastSeen: telemetry.timestamp,
                            type: 'wearable',
                            lastVitals: telemetry,
                        }
                    ]
                }
            }
            return {
                devices: state.devices.map((d) =>
                    d.deviceId === telemetry.deviceId
                        ? {
                            ...d,
                            status: 'online',
                            currentZone: telemetry.place,
                            lastSeen: telemetry.timestamp,
                            lastVitals: telemetry,
                        }
                        : d
                )
            }
        })
    },

    getOnlineCount: () => get().devices.filter((d) => d.status === 'online').length,
    getOfflineCount: () => get().devices.filter((d) => d.status !== 'online').length,
}))

export default useDeviceStore