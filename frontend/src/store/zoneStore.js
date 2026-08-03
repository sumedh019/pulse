import { create } from 'zustand'
import { getAllZoneEvents } from '../services/api'

// Maps deviceId → latest zone string
const useZoneStore = create((set, get) => ({
    // { [deviceId]: ZoneEvent }
    latestZoneByDevice: {},
    loading: false,
    error: null,

    fetchZoneEvents: async () => {
        set({ loading: true, error: null })
        try {
            const { data } = await getAllZoneEvents()
            // Keep only the latest event per device
            const map = {}
            data.forEach((ze) => {
                const existing = map[ze.deviceId]
                if (!existing || new Date(ze.timestamp) > new Date(existing.timestamp)) {
                    map[ze.deviceId] = ze
                }
            })
            set({ latestZoneByDevice: map, loading: false })
        } catch (e) {
            set({ error: e.message, loading: false })
        }
    },

    // Called by WebSocket on /topic/zones
    updateZone: (zoneEvent) => {
        set((state) => ({
            latestZoneByDevice: {
                ...state.latestZoneByDevice,
                [zoneEvent.deviceId]: zoneEvent
            }
        }))
    },

    // Returns array of deviceIds currently in a given zone
    getDeviceIdsInZone: (zone) => {
        const map = get().latestZoneByDevice
        return Object.values(map)
            .filter((ze) => ze.zone === zone)
            .map((ze) => ze.deviceId)
    }
}))

export default useZoneStore