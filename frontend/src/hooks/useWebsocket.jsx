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

    useEffect(() => {
        connectWebSocket(
            (client) => {
                // Broadcast telemetry — update device registry
                const s1 = subscribe('/topic/telemetry', (telemetry) => {
                    // console.log('[telemetry payload]', telemetry)
                    upsertDeviceFromTelemetry(telemetry)
                    const listeners = deviceListenersRef.current[telemetry.deviceId]
                    if (listeners) listeners.forEach((fn) => fn(telemetry))
                })

                // Alerts
                const s2 = subscribe('/topic/alerts', (alert) => {
                    addAlert(alert)
                })

                // Zone events
                const s3 = subscribe('/topic/zones', (zoneEvent) => {
                    updateZone(zoneEvent)
                })

                // Camera sensor data
                const s4 = subscribe('/topic/cameras', (cameraSensor) => {
                    updateCameraSensor(cameraSensor)
                })

                // Generic sensor data
                const s5 = subscribe('/topic/sensors', (reading) => {
                    updateGenericSensor(reading)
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
     * Used by MinerDetailPanel.
     * Returns an unsubscribe function.
     */
    function subscribeToDevice(deviceId, callback) {
        if (!deviceListenersRef.current[deviceId]) {
            deviceListenersRef.current[deviceId] = new Set()
        }
        deviceListenersRef.current[deviceId].add(callback)
        return () => {
            deviceListenersRef.current[deviceId]?.delete(callback)
        }
    }

    return { subscribeToDevice }
}
