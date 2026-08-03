import { useEffect, useRef } from 'react'
import { connectWebSocket, subscribe, disconnectWebSocket } from '../services/websocket'
import useDeviceStore from '../store/deviceStore'
import useAlertStore from '../store/alertStore'
import useZoneStore from '../store/zoneStore'
import useCameraStore from '../store/cameraStore'
import useGenericSensorStore from '../store/genericSensorStore'

/**
 * Mount once at the app root (inside App.jsx).
 * Connects to STOMP, subscribes to all backend topics,
 * and routes incoming messages into the correct Zustand store.
 *
 * Exposes:
 *  - subscribeToDevice(deviceId, cb) — per-device telemetry (MinerDetailPanel)
 *  - subscribeToStream(cb)           — every TELEMETRY / ZONE_EVENT /
 *                                      GENERIC_SENSOR message (Data Logs live feed)
 */
export default function useWebsocket() {
    const subscriptionsRef = useRef([])

    const upsertDeviceFromTelemetry = useDeviceStore((s) => s.upsertDeviceFromTelemetry)
    const addAlert                  = useAlertStore((s) => s.addAlert)
    const updateZone                = useZoneStore((s) => s.updateZone)
    const updateCameraSensor        = useCameraStore((s) => s.updateCameraSensor)
    const updateGenericSensor       = useGenericSensorStore((s) => s.updateGenericSensor)

    // Per-device telemetry listeners registry
    const deviceListenersRef = useRef({}) // { [deviceId]: Set<Function> }

    // Global stream listeners (all message types, for Data Logs live feed)
    const streamListenersRef = useRef(new Set())

    function emitStream(type, payload) {
        if (streamListenersRef.current.size === 0) return
        const event = { type, payload, receivedAt: Date.now() }
        streamListenersRef.current.forEach((fn) => {
            try { fn(event) } catch (e) { console.error('[WS] stream listener error:', e) }
        })
    }

    useEffect(() => {
        connectWebSocket(
            (client) => {
                // Broadcast telemetry — update device registry + per-device listeners + stream
                const s1 = subscribe('/topic/telemetry', (telemetry) => {

                    console.log("[WS] Telemetry received", telemetry);

                    upsertDeviceFromTelemetry(telemetry)
                    const listeners = deviceListenersRef.current[telemetry.deviceId]
                    if (listeners) listeners.forEach((fn) => {
                        try { fn(telemetry) } catch (e) { console.error('[WS] device listener error:', e) }
                    })
                    console.log("[WS] Stream listeners:", streamListenersRef.current.size);
                    emitStream('TELEMETRY', telemetry)
                })

                // Alerts
                const s2 = subscribe('/topic/alerts', (alert) => {
                    addAlert(alert)
                })

                // Zone events
                const s3 = subscribe('/topic/zones', (zoneEvent) => {
                    updateZone(zoneEvent)
                    emitStream('ZONE_EVENT', zoneEvent)
                })

                // Camera sensor data
                const s4 = subscribe('/topic/cameras', (cameraSensor) => {
                    updateCameraSensor(cameraSensor)
                })

                // Generic sensor data
                const s5 = subscribe('/topic/sensors', (reading) => {
                    updateGenericSensor(reading)
                    emitStream('GENERIC_SENSOR', reading)
                })

                subscriptionsRef.current = [s1, s2, s3, s4, s5].filter(Boolean)
            },
            () => {
                subscriptionsRef.current = []
            }
        )

        return () => {
            subscriptionsRef.current.forEach((sub) => sub?.unsubscribe())
            disconnectWebSocket()
        }
    }, []) // eslint-disable-line react-hooks/exhaustive-deps

    /**
     * Subscribe to a specific device's telemetry stream.
     * Returns an unsubscribe function.
     * A callback is REQUIRED — registering without one previously planted
     * `undefined` in the listener Set, and the next telemetry push threw a
     * TypeError that silently killed all later listeners for that device.
     */
    function subscribeToDevice(deviceId, callback) {
        if (typeof callback !== 'function') {
            console.warn('[WS] subscribeToDevice called without a callback — ignored')
            return () => {}
        }
        if (!deviceListenersRef.current[deviceId]) {
            deviceListenersRef.current[deviceId] = new Set()
        }
        deviceListenersRef.current[deviceId].add(callback)
        return () => {
            deviceListenersRef.current[deviceId]?.delete(callback)
        }
    }

    /**
     * Subscribe to ALL streamed message types (telemetry, zone events,
     * generic sensors). Callback receives { type, payload, receivedAt }.
     * Returns an unsubscribe function.
     */
    function subscribeToStream(callback) {
        console.log("[WS] DataLogs subscribed");
        if (typeof callback !== 'function') return () => {}
        streamListenersRef.current.add(callback)
        return () => { streamListenersRef.current.delete(callback) }
    }

    return { subscribeToDevice, subscribeToStream }
}