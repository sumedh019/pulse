import { Client } from '@stomp/stompjs'
import SockJS from 'sockjs-client'

let stompClient = null

/**
 * Connect to the backend WebSocket endpoint.
 * @param {Function} onConnected   - called when STOMP session is ready
 * @param {Function} onDisconnected - called on broker disconnect
 */
export function connectWebSocket(onConnected, onDisconnected) {
    stompClient = new Client({
        webSocketFactory: () => new SockJS('/ws'),
        reconnectDelay: 5000,
        onConnect: () => {
            console.log('[WS] STOMP connected')
            if (onConnected) onConnected(stompClient)
        },
        onDisconnect: () => {
            console.log('[WS] STOMP disconnected')
            if (onDisconnected) onDisconnected()
        },
        onStompError: (frame) => {
            console.error('[WS] STOMP error:', frame.headers['message'])
        }
    })
    stompClient.activate()
}

/**
 * Subscribe to a STOMP topic.
 * Returns the subscription object (call .unsubscribe() to cancel).
 */
export function subscribe(topic, callback) {
    if (!stompClient || !stompClient.connected) {
        console.warn(`[WS] Cannot subscribe to ${topic} — not connected yet`)
        return null
    }
    return stompClient.subscribe(topic, (message) => {
        try {
            const data = JSON.parse(message.body)
            callback(data)
        } catch (e) {
            console.error('[WS] Failed to parse message on', topic, e)
        }
    })
}

export function disconnectWebSocket() {
    if (stompClient) {
        stompClient.deactivate()
        stompClient = null
    }
}

export function getClient() {
    return stompClient
}