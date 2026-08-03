import { create } from 'zustand'
import {
    getLayoutZones,
    getLayoutTunnels,
    getLayoutCameras,
    createLayoutZone,
    updateLayoutZone,
    deleteLayoutZone,
    createLayoutTunnel,
    deleteLayoutTunnel,
    createLayoutCamera,
    updateLayoutCamera,
    deleteLayoutCamera,
} from '../services/api'

const useLayoutStore = create((set, get) => ({
    zones:   [],
    tunnels: [],
    cameras: [],
    loading: false,
    error:   null,

    // ── Fetch all ─────────────────────────────────────────────
    fetchLayout: async () => {
        set({ loading: true, error: null })
        try {
            const [z, t, c] = await Promise.all([
                getLayoutZones(),
                getLayoutTunnels(),
                getLayoutCameras(),
            ])
            set({ zones: z.data, tunnels: t.data, cameras: c.data, loading: false })
        } catch (e) {
            set({ error: e.message, loading: false })
        }
    },

    // ── Zone actions ──────────────────────────────────────────
    addZone: async (zone) => {
        const { data } = await createLayoutZone(zone)
        set((s) => ({ zones: [...s.zones, data] }))
        return data
    },

    updateZone: async (id, patch) => {
        const existing = get().zones.find((z) => z.id === id)
        const { data } = await updateLayoutZone(id, { ...existing, ...patch })
        set((s) => ({ zones: s.zones.map((z) => (z.id === id ? data : z)) }))
        return data
    },

    deleteZone: async (id) => {
        await deleteLayoutZone(id)
        // Cascade locally — mirror what backend does
        set((s) => ({
            zones:   s.zones.filter((z) => z.id !== id),
            tunnels: s.tunnels.filter((t) => t.fromZoneId !== id && t.toZoneId !== id),
            cameras: s.cameras.filter((c) => c.zoneId !== id),
        }))
    },

    // ── Tunnel actions ────────────────────────────────────────
    addTunnel: async (fromZoneId, toZoneId) => {
        // Prevent duplicates
        const exists = get().tunnels.some(
            (t) =>
                (t.fromZoneId === fromZoneId && t.toZoneId === toZoneId) ||
                (t.fromZoneId === toZoneId   && t.toZoneId === fromZoneId)
        )
        if (exists) return null
        const { data } = await createLayoutTunnel({ fromZoneId, toZoneId })
        set((s) => ({ tunnels: [...s.tunnels, data] }))
        return data
    },

    deleteTunnel: async (id) => {
        await deleteLayoutTunnel(id)
        set((s) => ({ tunnels: s.tunnels.filter((t) => t.id !== id) }))
    },

    // ── Camera actions ────────────────────────────────────────
    addCamera: async (camera) => {
        const { data } = await createLayoutCamera(camera)
        set((s) => ({ cameras: [...s.cameras, data] }))
        return data
    },

    updateCamera: async (id, patch) => {
        const existing = get().cameras.find((c) => c.id === id)
        const { data } = await updateLayoutCamera(id, { ...existing, ...patch })
        set((s) => ({ cameras: s.cameras.map((c) => (c.id === id ? data : c)) }))
        return data
    },

    deleteCamera: async (id) => {
        await deleteLayoutCamera(id)
        set((s) => ({ cameras: s.cameras.filter((c) => c.id !== id) }))
    },

    // ── Helpers ───────────────────────────────────────────────
    getZoneById: (id) => get().zones.find((z) => z.id === id) ?? null,
}))

export default useLayoutStore