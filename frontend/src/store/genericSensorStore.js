import { create } from 'zustand'
import { subscribeWithSelector } from 'zustand/middleware'
import { getLatestGenericSensors } from '../services/api'

const useGenericSensorStore = create(
    subscribeWithSelector((set, get) => ({
        // { [deviceId]: GenericSensorReading }
        latestByDevice: {},
        loading: false,
        error:   null,

        fetchLatest: async () => {
            set({ loading: true, error: null })
            try {
                // Uses GET /api/sensors/latest — one aggregation, not all documents
                const { data } = await getLatestGenericSensors()
                const map = {}
                data.forEach((gs) => { map[gs.deviceId] = gs })
                set({ latestByDevice: map, loading: false })
            } catch (e) {
                set({ error: e.message, loading: false })
            }
        },

        // Called by WebSocket on /topic/sensors
        updateGenericSensor: (reading) => {
            set((state) => ({
                latestByDevice: {
                    ...state.latestByDevice,
                    [reading.deviceId]: reading,
                },
            }))
        },

        getLatestForDevice: (deviceId) => get().latestByDevice[deviceId] ?? null,

        getAllLatest: (sensorType) => {
            const all = Object.values(get().latestByDevice)
            return sensorType ? all.filter((r) => r.sensorType === sensorType) : all
        },
    }))
)

export default useGenericSensorStore