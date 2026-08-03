import { create } from 'zustand'

const MAX_ROWS = 500

const useLogStore = create((set, get) => ({
    liveRows: [],

    addRow: (event, seq) => {
        const row = {
            _key: seq,
            type: event.type,
            receivedAt: event.receivedAt,
            ...event.payload,
        }
        set((state) => {
            const next = [row, ...state.liveRows]
            return { liveRows: next.length > MAX_ROWS ? next.slice(0, MAX_ROWS) : next }
        })
    },

    clearRows: () => set({ liveRows: [] }),
}))

export default useLogStore