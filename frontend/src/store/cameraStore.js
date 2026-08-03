import { create } from 'zustand'
import { getAllCameraSensors } from '../services/api'

const useCameraStore = create((set, get) => ({
    // { [cameraId]: CameraSensor }
    latestSensorByCamera: {},
    loading: false,
    error: null,

    fetchCameraSensors: async () => {
        set({ loading: true, error: null })
        try {
            const { data } = await getAllCameraSensors()
            const map = {}
            data.forEach((cs) => {
                const existing = map[cs.cameraId]
                if (!existing || new Date(cs.timestamp) > new Date(existing.timestamp)) {
                    map[cs.cameraId] = cs
                }
            })
            set({ latestSensorByCamera: map, loading: false })
        } catch (e) {
            set({ error: e.message, loading: false })
        }
    },

    // Called by WebSocket on /topic/cameras
    updateCameraSensor: (cameraSensor) => {
        set((state) => ({
            latestSensorByCamera: {
                ...state.latestSensorByCamera,
                [cameraSensor.cameraId]: cameraSensor
            }
        }))
    },

    getLatestForCamera: (cameraId) => get().latestSensorByCamera[cameraId] ?? null,

    getCameraIds: () => Object.keys(get().latestSensorByCamera)
}))

export default useCameraStore