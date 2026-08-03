import { useState, useEffect, useRef } from 'react'
import { X, Pencil, Check, Plus, Video, ArrowRight, Trash2 } from 'lucide-react'
import useDeviceStore from '../store/deviceStore'
import useAlertStore from '../store/alertStore'
import useZoneStore from '../store/zoneStore'
import useLayoutStore from '../store/layoutStore'
import useCameraStore from '../store/cameraStore'
import MinerDetailPanel from './MinerDetailPanel'
import { useNavigate } from 'react-router-dom'

const ZONE_RADIUS = 42
const MINER_DOT_R = 9
const SVG_W       = 800
const SVG_H       = 500

// ── Helpers ───────────────────────────────────────────────────
function minerPositions(count, cx, cy) {
    if (count === 0) return []
    if (count === 1) return [{ x: cx, y: cy }]
    const positions = []
    const spread = 18
    for (let i = 0; i < count; i++) {
        const angle = (2 * Math.PI * i) / count - Math.PI / 2
        positions.push({
            x: cx + spread * Math.cos(angle),
            y: cy + spread * Math.sin(angle),
        })
    }
    return positions
}

function svgPoint(svgEl, clientX, clientY) {
    const pt = svgEl.createSVGPoint()
    pt.x = clientX
    pt.y = clientY
    return pt.matrixTransform(svgEl.getScreenCTM().inverse())
}

function zoneHealthColor(minerIds, hasCritical, alerts) {
    const zoneAlerts = alerts.filter((a) => minerIds.includes(a.deviceId))

    if (zoneAlerts.some((a) => a.severity === 'CRITICAL') || minerIds.some((id) => hasCritical(id))) {
        return {
            stroke: '#DC2626',
            fill: '#FEF2F2',
            glow: '#FCA5A540',
        }
    }

    if (zoneAlerts.some((a) => a.severity === 'WARNING')) {
        return {
            stroke: '#D97706',
            fill: '#FFFBEB',
            glow: '#FCD34D40',
        }
    }

    if (minerIds.length > 0) {
        return {
            stroke: '#10B981',
            fill: '#1E293B',
            glow: '#10B98120',
        }
    }

    return {
        stroke: '#64748B',
        fill: '#2f4261ff',
        glow: null,
    }
}

// ── InputModal ────────────────────────────────────────────────
function InputModal({ title, placeholder, defaultValue = '', onConfirm, onCancel }) {
    const [value, setValue] = useState(defaultValue)
    const inputRef = useRef(null)

    useEffect(() => {
        inputRef.current?.focus()
        inputRef.current?.select()
    }, [])

    function handleKeyDown(e) {
        if (e.key === 'Enter' && value.trim()) onConfirm(value.trim())
        if (e.key === 'Escape') onCancel()
    }

    return (
        <div style={modalStyles.overlay} onClick={onCancel}>
            <div style={modalStyles.box} onClick={(e) => e.stopPropagation()}>
                <span style={modalStyles.title}>{title}</span>
                <input
                    ref={inputRef}
                    style={modalStyles.input}
                    value={value}
                    placeholder={placeholder}
                    onChange={(e) => setValue(e.target.value)}
                    onKeyDown={handleKeyDown}
                />
                <div style={modalStyles.buttons}>
                    <button style={modalStyles.cancel} onClick={onCancel}>Cancel</button>
                    <button
                        style={{ ...modalStyles.confirm, opacity: value.trim() ? 1 : 0.4 }}
                        onClick={() => value.trim() && onConfirm(value.trim())}
                        disabled={!value.trim()}
                    >
                        Confirm
                    </button>
                </div>
            </div>
        </div>
    )
}

// ── Zone Sidebar ──────────────────────────────────────────────
function ZoneSidebar({ zone, minerIds, devices, hasCritical, cameras, getLatestForCamera, onMinerClick, onClose }) {
    const envData = cameras
        .filter((c) => c.zoneId === zone.id)
        .map((c) => ({ cam: c, sensor: getLatestForCamera(c.id) }))
        .filter((e) => e.sensor)

    return (
        <div style={sidebarStyles.wrapper}>
            <div style={sidebarStyles.header}>
                <span style={sidebarStyles.zoneName}>ZONE {zone.name}</span>
                <button style={sidebarStyles.closeBtn} onClick={onClose}>
                    <X size={13} strokeWidth={2.2} />
                </button>
            </div>

            {/* Miners */}
            <div style={sidebarStyles.section}>
                <span style={sidebarStyles.sectionLabel}>PERSONNEL ({minerIds.length})</span>
                {minerIds.length === 0 && (
                    <div style={sidebarStyles.empty}>No miners in this zone</div>
                )}
                {minerIds.map((id) => {
                    const device     = devices.find((d) => d.deviceId === id)
                    const isCritical = hasCritical(id)
                    const isOnline   = device?.status === 'online'
                    const dotColor   = isCritical ? '#ef4444' : isOnline ? '#22c55e' : '#64748b'
                    const vitals     = device?.lastVitals ?? null

                    return (
                        <div
                            key={id}
                            style={{
                                ...sidebarStyles.minerRow,
                                borderLeft: `3px solid ${dotColor}`,
                                background: isCritical ? '#FEF2F2' : '#F8FAFC',
                                cursor: 'pointer',
                            }}
                            onClick={() => onMinerClick(id)}
                        >
                            <div style={sidebarStyles.minerTop}>
                                <span style={{ ...sidebarStyles.minerId, color: dotColor }}>{id}</span>
                                <span style={{
                                    ...sidebarStyles.statusPill,
                                    color: dotColor,
                                    background: `${dotColor}20`,
                                    border: `1px solid ${dotColor}40`,
                                }}>
                                    {isCritical ? 'CRITICAL' : isOnline ? 'ONLINE' : 'OFFLINE'}
                                </span>
                            </div>
                            {vitals && (
                                <div style={sidebarStyles.vitalsRow}>
                                    <VitalChip label="HR" value={vitals.heartRate ? `${Math.round(vitals.heartRate)} bpm` : '—'} warn={vitals.heartRate > 120 || vitals.heartRate < 40} />
                                    <VitalChip label="SpO₂" value={vitals.spo2 ? `${Math.round(vitals.spo2)}%` : '—'} warn={vitals.spo2 < 90} />
                                    <VitalChip label="Temp" value={vitals.temperature ? `${vitals.temperature.toFixed(1)}°` : '—'} warn={vitals.temperature > 39.5} />
                                </div>
                            )}
                            {!vitals && (
                                <div style={sidebarStyles.noVitals}>No vitals data</div>
                            )}
                        </div>
                    )
                })}
            </div>

            {/* Environmental */}
            {envData.length > 0 && (
                <div style={sidebarStyles.section}>
                    <span style={sidebarStyles.sectionLabel}>ENVIRONMENT</span>
                    {envData.map(({ cam, sensor }) => (
                        <div key={cam.id} style={sidebarStyles.envCard}>
                            <span style={sidebarStyles.camId}>{cam.id}</span>
                            <div style={sidebarStyles.envGrid}>
                                <EnvChip label="Temp"  value={sensor.temperature != null ? `${sensor.temperature.toFixed(1)}°C` : '—'} warn={sensor.temperature > 35} />
                                <EnvChip label="Hum"   value={sensor.humidity != null ? `${Math.round(sensor.humidity)}%` : '—'} />
                                <EnvChip label="CO"    value={sensor.coLevel != null ? `${sensor.coLevel.toFixed(1)} ppm` : '—'} warn={sensor.coLevel > 50} />
                                <EnvChip label="CH₄"   value={sensor.ch4Level != null ? `${sensor.ch4Level.toFixed(1)}%` : '—'} warn={sensor.ch4Level > 1} />
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    )
}

function VitalChip({ label, value, warn }) {
    return (
        <div style={sidebarStyles.vitalChip}>
            <span style={sidebarStyles.chipLabel}>{label}</span>
            <span style={{ ...sidebarStyles.chipValue, color: warn ? '#DC2626' : '#10B981' }}> {value}</span>
        </div>
    )
}

function EnvChip({ label, value, warn }) {
    return (
        <div style={sidebarStyles.envChip}>
            <span style={sidebarStyles.chipLabel}>{label}</span>
            <span style={{ ...sidebarStyles.chipValue, color: warn ? '#D97706' : '#374151' }}> {value}</span>
        </div>
    )
}

// ── Main component ────────────────────────────────────────────
export default function MineMap({ subscribeToDevice }) {
    const navigate = useNavigate()
    const devices            = useDeviceStore((s) => s.devices)
    const latestZoneByDevice = useZoneStore((s) => s.latestZoneByDevice)
    console.log(latestZoneByDevice);
    // const getDeviceIdsInZone = (zone) =>
    //     Object.values(latestZoneByDevice)
    //         .filter((ze) => ze.zone === zone)
    //         .map((ze) => ze.deviceId)

    const getDeviceIdsInZone = (zone) => {
    return Object.values(latestZoneByDevice)
        .filter((ze) =>
            ze.zone?.toUpperCase().startsWith(`ZONE ${zone}`.toUpperCase())
        )
        .map((ze) => ze.deviceId);
};

    const hasCritical        = useAlertStore((s) => s.hasCriticalForDevice)
    const alerts             = useAlertStore((s) => s.alerts)

    const zones        = useLayoutStore((s) => s.zones)
    const tunnels      = useLayoutStore((s) => s.tunnels)
    const cameras      = useLayoutStore((s) => s.cameras)
    const fetchLayout  = useLayoutStore((s) => s.fetchLayout)
    const addZone      = useLayoutStore((s) => s.addZone)
    const updateZone   = useLayoutStore((s) => s.updateZone)
    const deleteZone   = useLayoutStore((s) => s.deleteZone)
    const addTunnel    = useLayoutStore((s) => s.addTunnel)
    const deleteTunnel = useLayoutStore((s) => s.deleteTunnel)
    const addCamera    = useLayoutStore((s) => s.addCamera)
    const updateCamera = useLayoutStore((s) => s.updateCamera)
    const deleteCamera = useLayoutStore((s) => s.deleteCamera)

    const fetchZoneEvents = useZoneStore((s) => s.fetchZoneEvents)

    const getLatestForCamera  = useCameraStore((s) => s.getLatestForCamera)
    const fetchCameraSensors  = useCameraStore((s) => s.fetchCameraSensors)

    const [selectedMiner,  setSelectedMiner]  = useState(null)
    const [selectedZone,   setSelectedZone]   = useState(null)
    const [hoveredMiner,   setHoveredMiner]   = useState(null)

    const [editMode,    setEditMode]    = useState(false)
    const [tunnelStart, setTunnelStart] = useState(null)
    const [dragging,    setDragging]    = useState(null)
    const [contextMenu, setContextMenu] = useState(null)

    const [modal, setModal] = useState(null)

    const svgRef = useRef(null)

    // useEffect(() => {
    //     fetchLayout()
    //     fetchCameraSensors()
    // }, [])

    useEffect(() => {
    fetchLayout()
    fetchCameraSensors()
    fetchZoneEvents()
}, [])

    function openModal(title, placeholder, defaultValue, onConfirm) {
        setModal({ title, placeholder, defaultValue, onConfirm })
    }
    function closeModal() { setModal(null) }

    function handleSvgClick(e) {
        if (contextMenu) closeContextMenu()
    }

    function handleAddZone() {
        openModal('New Zone', 'Zone name (e.g. G)', '', (name) => {
            const x = Math.round(SVG_W / 2 + (Math.random() - 0.5) * 80)
            const y = Math.round(SVG_H / 2 + (Math.random() - 0.5) * 80)
            addZone({ name: name.toUpperCase(), x, y })
            closeModal()
        })
    }

    function handleZoneClick(e, zone) {
        e.stopPropagation()
        closeContextMenu()
        if (editMode) {
            if (tunnelStart) {
                if (tunnelStart !== zone.id) addTunnel(tunnelStart, zone.id)
                setTunnelStart(null)
            } else {
                setDragging(null)
                setContextMenu({ type: 'zone', id: zone.id, name: zone.name, x: e.clientX, y: e.clientY })
            }
        } else {
            setSelectedZone(selectedZone?.id === zone.id ? null : zone)
        }
    }

    function handleTunnelClick(e, tunnel) {
        if (!editMode) return
        e.stopPropagation()
        closeContextMenu()
        setDragging(null)
        setContextMenu({ type: 'tunnel', id: tunnel.id, x: e.clientX, y: e.clientY })
    }

    function handleCameraClick(e, cam) {
        if (!editMode) return
        e.stopPropagation()
        closeContextMenu()
        setDragging(null)
        setContextMenu({ type: 'camera', id: cam.id, zoneId: cam.zoneId, udpPort: cam.udpPort, x: e.clientX, y: e.clientY })
    }

    function handleDragStart(e, type, id) {
        if (!editMode) return
        e.stopPropagation()
        closeContextMenu()
        setTunnelStart(null)
        setDragging({ type, id })
    }

    function handleMouseMove(e) {
        if (!dragging) return
        // Guard: if the dragged item was deleted mid-drag, kill the drag
        const exists = dragging.type === 'zone'
            ? zones.some((z) => z.id === dragging.id)
            : cameras.some((c) => c.id === dragging.id)
        if (!exists) { setDragging(null); return }

        const pt = svgPoint(svgRef.current, e.clientX, e.clientY)
        const x = Math.round(Math.max(ZONE_RADIUS, Math.min(SVG_W - ZONE_RADIUS, pt.x)))
        const y = Math.round(Math.max(ZONE_RADIUS, Math.min(SVG_H - ZONE_RADIUS, pt.y)))
        if (dragging.type === 'zone') {
            useLayoutStore.setState((s) => ({
                zones: s.zones.map((z) => z.id === dragging.id ? { ...z, x, y } : z)
            }))
        } else {
            useLayoutStore.setState((s) => ({
                cameras: s.cameras.map((c) => c.id === dragging.id ? { ...c, x, y } : c)
            }))
        }
    }

    async function handleMouseUp() {
        if (!dragging) return
        try {
            const item = dragging.type === 'zone'
                ? zones.find((z) => z.id === dragging.id)
                : cameras.find((c) => c.id === dragging.id)
            // Guard: item may have been deleted while dragging — do NOT
            // persist, or a partial ghost document gets recreated in MongoDB
            if (!item) return
            if (dragging.type === 'zone') await updateZone(dragging.id, { ...item })
            else                          await updateCamera(dragging.id, { ...item })
        } catch (err) {
            console.error('Failed to persist position:', err)
        } finally {
            setDragging(null)
        }
    }

    function closeContextMenu() { setContextMenu(null) }

    function ctxStartTunnel() {
        setTunnelStart(contextMenu.id)
        closeContextMenu()
    }

    function ctxDeleteZone() {
        const name = contextMenu.name
        const id   = contextMenu.id
        closeContextMenu()
        setDragging(null)
        openModal(
            `Delete Zone "${name}"?`,
            `Type "${name}" to confirm`,
            '',
            (input) => {
                if (input.toUpperCase() === name.toUpperCase()) deleteZone(id)
                closeModal()
            }
        )
    }

    function ctxDeleteTunnel() {
        deleteTunnel(contextMenu.id)
        closeContextMenu()
    }

    function ctxAddCamera() {
        const zoneId = contextMenu.id
        closeContextMenu()
        openModal('Add Camera — UDP Port', 'e.g. 6767', '', (port) => {
            const zone = zones.find((z) => z.id === zoneId)
            addCamera({ zoneId, udpPort: parseInt(port, 10), x: Math.round(zone.x + 20), y: Math.round(zone.y - 28) })
            closeModal()
        })
    }

    function ctxEditCamera() {
        const id      = contextMenu.id
        const current = String(contextMenu.udpPort ?? '')
        closeContextMenu()
        openModal('Edit UDP Port', 'e.g. 6768', current, (port) => {
            updateCamera(id, { udpPort: parseInt(port, 10) })
            closeModal()
        })
    }

    function ctxDeleteCamera() {
        setDragging(null)
        deleteCamera(contextMenu.id)
        closeContextMenu()
    }

    function handleCameraViewClick(e, cam) {
        if (editMode) { handleCameraClick(e, cam); return }
        navigate('/cameras', { state: { cameraId: cam.id } })
    }

    // ── Render ────────────────────────────────────────────────
    return (
        <div style={styles.outer} onClick={contextMenu ? closeContextMenu : undefined}>
            <div style={{ ...styles.wrapper, display: 'flex', flexDirection: 'column' }}>
                {/* Header */}
                <div style={styles.header}>
                    <span style={styles.title}>Mine Layout</span>
                    <div style={styles.headerRight}>
                        {editMode && tunnelStart && (
                            <span style={styles.hint}>Click a second zone to draw tunnel · ESC to cancel</span>
                        )}
                        {editMode && !tunnelStart && (
                            <span style={styles.hint}>Drag zones · click zone/tunnel/camera to edit</span>
                        )}
                        {editMode && (
                            <button style={styles.addZoneBtn} onClick={handleAddZone}>
                                <Plus size={13} strokeWidth={2.2} /> Add Zone
                            </button>
                        )}
                        <button
                            style={{ ...styles.editBtn, ...(editMode ? styles.editBtnActive : {}) }}
                            onClick={() => { setEditMode((v) => !v); setTunnelStart(null); setDragging(null); closeContextMenu(); setSelectedZone(null) }}
                        >
                            {editMode
                                ? <><Check size={13} strokeWidth={2.2} /> Done Editing</>
                                : <><Pencil size={13} strokeWidth={2.2} /> Edit Layout</>}
                        </button>
                        <div style={styles.legend}>
                           <LegendDot color="#10B981" label="Online" />
                            <LegendDot color="#DC2626" label="Critical" />
                            <LegendDot color="#9CA3AF" label="Offline" />
                            <LegendDot color="#D97706" label="Camera" isCamera />   
                        </div>
                    </div>
                </div>

                {/* Map + Sidebar */}
                <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
                    <svg
                        ref={svgRef}
                        viewBox={`0 0 ${SVG_W} ${SVG_H}`}
                        style={{ ...styles.svg, flex: 1, cursor: editMode ? (tunnelStart ? 'crosshair' : 'default') : 'default' }}
                        xmlns="http://www.w3.org/2000/svg"
                        onClick={handleSvgClick}
                        onMouseMove={handleMouseMove}
                        onMouseUp={handleMouseUp}
                        onMouseLeave={handleMouseUp}
                        onKeyDown={(e) => { if (e.key === 'Escape') { setTunnelStart(null); setDragging(null); closeContextMenu(); setSelectedZone(null) } }}
                        tabIndex={0}
                    >
                        {/* Tunnels */}
                        {tunnels.map((tunnel) => {
                            const a = zones.find((z) => z.id === tunnel.fromZoneId)
                            const b = zones.find((z) => z.id === tunnel.toZoneId)
                            if (!a || !b) return null
                            return (
                                <g key={tunnel.id}>
                                   <line
                                    x1={a.x}
                                    y1={a.y}
                                    x2={b.x}
                                    y2={b.y}
                                    stroke="#64748B"
                                    strokeWidth={4}
                                    strokeDasharray="10 6"
                                    strokeLinecap="round"
                                />
                                </g>
                            )
                        })}

                        {/* Zones */}
                        {zones.map((zone) => {
                            console.log(zone)
                            const minerIds  = getDeviceIdsInZone(zone.name)
                            const isEmpty   = minerIds.length === 0
                            const positions = minerPositions(minerIds.length, zone.x, zone.y)
                            const isStart   = tunnelStart === zone.id
                            const health    = zoneHealthColor(minerIds, hasCritical, alerts)
                            const isSelected = selectedZone?.id === zone.id

                            return (
                                <g key={zone.id}>
                                    {isSelected && !editMode && (
                                        <circle
                                            cx={zone.x} cy={zone.y} r={ZONE_RADIUS + 6}
                                            fill="none" stroke="#6366f1" strokeWidth={1.5}
                                            strokeDasharray="4 3"
                                            style={{ pointerEvents: 'none' }}
                                        />
                                    )}
                                    {isStart && (
                                        <circle
                                            cx={zone.x} cy={zone.y} r={ZONE_RADIUS + 4}
                                            fill="none" stroke="#6366f1" strokeWidth={2}
                                            style={{ pointerEvents: 'none' }}
                                        />
                                    )}
                                    <circle cx={zone.x} cy={zone.y} r={ZONE_RADIUS}
                                          fill={editMode ? '#F9FAFB' : health.fill}
                                          stroke={editMode ? '#9CA3AF' : health.stroke}
                                          strokeWidth={editMode ? 2 : (minerIds.length > 0 ? 2 : 1.5)}
                                          style={{ cursor: editMode ? 'grab' : 'pointer', transition: 'stroke 0.3s, fill 0.3s' }}
                                          onClick={(e) => handleZoneClick(e, zone)}
                                          onMouseDown={(e) => { if (editMode && !tunnelStart) handleDragStart(e, 'zone', zone.id) }}
/>
                                    <text
                                          x={zone.x}
                                          y={zone.y - ZONE_RADIUS - 6}
                                          textAnchor="middle"
                                          fill="#374151"
                                          fontSize="11"
                                          fontFamily="monospace"
                                          fontWeight="600"
                                          letterSpacing="1"
                                          style={{ pointerEvents: 'none' }}
                                        >
                                            {`ZONE ${zone.name}`}
                                    </text>
                                    {minerIds.length > 0 && (
                                        <text
                                            x={zone.x + ZONE_RADIUS - 2}
                                            y={zone.y - ZONE_RADIUS + 2}
                                            textAnchor="middle"
                                            fill="#6B7280"
                                            fontSize="9"
                                            fontFamily="monospace"
                                            style={{ pointerEvents: 'none' }}
>
                                            {minerIds.length}
                                        </text>
                                    )}
                                    {isEmpty && (
                                        <text
                                            x={zone.x}
                                            y={zone.y + 5}
                                            textAnchor="middle"
                                            fill={editMode ? '#10B981' : health.stroke + '55'}
                                            fontSize="20"
                                            style={{ pointerEvents: 'none' }}
                                        >
                                            <circle
                                                cx={zone.x}
                                                cy={zone.y - 10}
                                                r={6}
                                                fill="rgba(16, 185, 129, 0.25)"
                                                stroke="#10B981"
                                                strokeWidth="2"
                                            />
                                            <text
                                                x={zone.x}
                                                y={zone.y - 6}
                                                textAnchor="middle"
                                                fill="#10B981"
                                                fontSize="14"
                                                fontWeight="bold"
                                            >
                                                ✓
                                            </text>
                                            ✓
                                        </text>
                                    )}

                                    {!editMode && positions.map((pos, idx) => {
                                        const deviceId   = minerIds[idx]
                                        const isCritical = hasCritical(deviceId)
                                        const device     = devices.find((d) => d.deviceId === deviceId)
                                        const isOnline   = device?.status === 'online'
                                        const dotColor = isCritical ? '#DC2626' : isOnline ? '#10B981' : '#9CA3AF'
                                        const isHovered  = hoveredMiner === deviceId
                                        return (
                                            <g key={deviceId}>
                                                {isCritical && (
                                                    <circle cx={pos.x} cy={pos.y} r={MINER_DOT_R + 5}
                                                            fill="none" stroke="#ef4444" strokeWidth={1} opacity={0.5}
                                                            style={{ animation: 'pulse 1s infinite' }}
                                                    />
                                                )}
                                                <circle
                                                    cx={pos.x} cy={pos.y}
                                                    r={isHovered ? MINER_DOT_R + 2 : MINER_DOT_R}
                                                    fill={dotColor} stroke="#F3F4F6" strokeWidth={2}
                                                    style={{ cursor: 'pointer', transition: 'r 0.15s' }}
                                                    onClick={(e) => { e.stopPropagation(); setSelectedMiner(deviceId) }}
                                                    onMouseEnter={() => setHoveredMiner(deviceId)}
                                                    onMouseLeave={() => setHoveredMiner(null)}
                                                />
                                                {isHovered && (
                                                    <text
                                                        x={pos.x}
                                                        y={pos.y - MINER_DOT_R - 5}
                                                        textAnchor="middle"
                                                        fill="#111827"
                                                        fontSize="9"
                                                        fontFamily="monospace"
                                                        style={{ pointerEvents: 'none' }}
                                                    >{deviceId}</text>
                                                )}
                                            </g>
                                        )
                                    })}
                                </g>
                            )
                        })}

                        {/* Cameras — SVG camera glyph (video shape) instead of hexagon */}
                        {cameras.map((cam) => (
                            <g key={cam.id} style={{ cursor: 'pointer' }}
                               onClick={(e) => handleCameraViewClick(e, cam)}
                               onMouseDown={(e) => { if (editMode) handleDragStart(e, 'camera', cam.id) }}
                            >
                                <circle cx={cam.x} cy={cam.y} r={11}
                                        fill="#FFFBEB"
                                        stroke={editMode ? '#f97316' : '#f97316'}
                                        strokeWidth={editMode ? 2 : 1.5}
                                />  
                                {/* camera body */}
                                <rect
                                    x={cam.x - 5}
                                    y={cam.y - 3}
                                    width={7}
                                    height={6}
                                    rx={1.2}
                                    fill="#D97706"
                                    style={{ pointerEvents: 'none' }}
                                />
                                {/* camera lens/triangle */}
                                <path d={`M ${cam.x + 2} ${cam.y - 1.5} L ${cam.x + 5} ${cam.y - 3} L ${cam.x + 5} ${cam.y + 3} L ${cam.x + 2} ${cam.y + 1.5} Z`}
                                    fill="#D97706"
                                    style={{ pointerEvents: 'none' }}
                                />
                            </g>
                        ))}

                        {/* Edit mode: + badge below each zone */}
                        {editMode && zones.map((zone) => (
                            <g key={`addcam-${zone.id}`} style={{ cursor: 'pointer' }}
                               onClick={(e) => {
                                   e.stopPropagation()
                                   setDragging(null)
                                   setContextMenu({ type: 'zone', id: zone.id, name: zone.name, x: e.clientX, y: e.clientY })
                               }}
                            >
                                <circle cx={zone.x} cy={zone.y + ZONE_RADIUS + 14} r={8} fill="#FFFFFF" stroke="#D1D5DB" strokeWidth={1}/>
                                <text x={zone.x} y={zone.y + ZONE_RADIUS + 19} textAnchor="middle" fontSize="11" fill="#475569" style={{ pointerEvents: 'none' }}>+</text>
                            </g>
                        ))}
                    </svg>

                    {/* Zone sidebar */}
                    {selectedZone && !editMode && (
                        <ZoneSidebar
                            zone={selectedZone}
                            minerIds={getDeviceIdsInZone(selectedZone.name)}
                            devices={devices}
                            hasCritical={hasCritical}
                            cameras={cameras}
                            getLatestForCamera={getLatestForCamera}
                            onMinerClick={(id) => setSelectedMiner(id)}
                            onClose={() => setSelectedZone(null)}
                        />
                    )}
                </div>
            </div>

            {/* Context menu */}
            {contextMenu && (
                <ContextMenu
                    menu={contextMenu}
                    onStartTunnel={ctxStartTunnel}
                    onAddCamera={ctxAddCamera}
                    onDeleteZone={ctxDeleteZone}
                    onDeleteTunnel={ctxDeleteTunnel}
                    onEditCamera={ctxEditCamera}
                    onDeleteCamera={ctxDeleteCamera}
                    onClose={closeContextMenu}
                />
            )}

            {modal && (
                <InputModal
                    title={modal.title}
                    placeholder={modal.placeholder}
                    defaultValue={modal.defaultValue}
                    onConfirm={modal.onConfirm}
                    onCancel={closeModal}
                />
            )}

            {selectedMiner && (
                <MinerDetailPanel
                    deviceId={selectedMiner}
                    onClose={() => setSelectedMiner(null)}
                    subscribeToDevice={subscribeToDevice}
                />
            )}
        </div>
    )
}

// ── Context menu ──────────────────────────────────────────────
function ContextMenu({ menu, onStartTunnel, onAddCamera, onDeleteZone, onDeleteTunnel, onEditCamera, onDeleteCamera, onClose }) {
    return (
        <div style={{ ...ctxStyles.menu, top: menu.y, left: menu.x }} onClick={(e) => e.stopPropagation()}>
            {menu.type === 'zone' && (<>
                <button style={ctxStyles.item} onClick={onStartTunnel}>
                    <ArrowRight size={13} strokeWidth={2} /> Draw Tunnel From Here
                </button>
                <button style={ctxStyles.item} onClick={onAddCamera}>
                    <Video size={13} strokeWidth={2} /> Add Camera
                </button>
                <div style={ctxStyles.divider} />
                <button style={{ ...ctxStyles.item, ...ctxStyles.danger }} onClick={onDeleteZone}>
                    <Trash2 size={13} strokeWidth={2} /> Delete Zone
                </button>
            </>)}
            {menu.type === 'tunnel' && (
                <button style={{ ...ctxStyles.item, ...ctxStyles.danger }} onClick={onDeleteTunnel}>
                    <Trash2 size={13} strokeWidth={2} /> Delete Tunnel
                </button>
            )}
            {menu.type === 'camera' && (<>
                <button style={ctxStyles.item} onClick={onEditCamera}>
                    <Pencil size={13} strokeWidth={2} /> Edit UDP Port
                </button>
                <div style={ctxStyles.divider} />
                <button style={{ ...ctxStyles.item, ...ctxStyles.danger }} onClick={onDeleteCamera}>
                    <Trash2 size={13} strokeWidth={2} /> Delete Camera
                </button>
            </>)}
            <div style={ctxStyles.divider} />
            <button style={ctxStyles.item} onClick={onClose}>Cancel</button>
        </div>
    )
}

function LegendDot({ color, label, isCamera }) {
    return (
        <div style={styles.legendItem}>
            {isCamera
                ? <Video size={11} strokeWidth={2} style={{ color: '#D97706' }} />
                : <div style={{ ...styles.legendDot, background: color }} />}
            <span style={styles.legendLabel}>{label}</span>
        </div>
    )
}

// ── Styles ────────────────────────────────────────────────────
const styles = {
    outer:       { position: 'relative' },
    wrapper:     { background: '#f4ba4eff', border: '1px solid #E5E7EB', borderRadius: '8px', overflow: 'hidden' },
    header: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '11px 16px', borderBottom: '1px solid #E5E7EB', flexWrap: 'wrap', gap: '8px', },
    headerRight: { display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' },
    title: {fontSize: '11.5px', fontWeight: 600, color: '#374151',letterSpacing: '0.08em', textTransform: 'uppercase',},
    hint: {
    fontSize: '11px',
    color: '#2563EB',
},
    editBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    fontSize: '12px',
    fontWeight: 500,
    padding: '6px 12px',
    borderRadius: '7px',
    border: '1px solid #779dd5ff',
    background: '#FFFFFF',
    color: '#6B7280',
    cursor: 'pointer',
},
    editBtnActive: {
    border: '1px solid #93C5FD',
    color: '#2563EB',
    background: '#DBEAFE',
},
    addZoneBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    fontSize: '12px',
    fontWeight: 500,
    padding: '6px 12px',
    borderRadius: '7px',
    border: '1px solid #6EE7B7',
    background: '#ECFDF5',
    color: '#10B981',
    cursor: 'pointer',
},
    legend:      { display: 'flex', gap: '12px', alignItems: 'center' },
    legendItem:  { display: 'flex', alignItems: 'center', gap: '5px' },
    legendDot:   { width: '7px', height: '7px', borderRadius: '50%' },
    legendLabel: {
    fontSize: '11px',
    color: '#6B7280',
},
    svg: {
    width: '100%',
    height: 'auto',
    display: 'block',
    background: '#d8eaf3ff',
    outline: 'none',
},
}

const ctxStyles = {
    menu: {
    position: 'fixed',
    background: '#FFFFFF',
    border: '1px solid #E5E7EB',
    borderRadius: '10px',
    padding: '6px',
    zIndex: 1000,
    minWidth: '200px',
    boxShadow: '0 12px 32px rgba(0,0,0,0.12)',
},
    item: {
    display: 'flex',
    alignItems: 'center',
    gap: '9px',
    width: '100%',
    padding: '8px 12px',
    background: 'none',
    border: 'none',
    borderRadius: '6px',
    color: '#374151',
    fontSize: '13px',
    textAlign: 'left',
    cursor: 'pointer',
},
    danger: {
    color: '#DC2626',
},
    divider: {
    height: '1px',
    background: '#E5E7EB',
    margin: '4px 0',
},
}

const modalStyles = {
    overlay: {
    position: 'absolute',
    inset: 0,
    background: 'rgba(17,24,39,0.45)',
    backdropFilter: 'blur(4px)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 200,
},
    box: {
    background: '#FFFFFF',
    border: '1px solid #E5E7EB',
    borderRadius: '12px',
    padding: '24px',
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
    minWidth: '320px',
    boxShadow: '0 20px 48px rgba(0,0,0,0.12)',
},
    title: {
    fontSize: '14px',
    fontWeight: 600,
    color: '#111827',
},
    input: {
    background: '#FFFFFF',
    border: '1px solid #D1D5DB',
    borderRadius: '8px',
    color: '#111827',
    fontSize: '13px',
    fontFamily: 'monospace',
    padding: '10px 12px',
    outline: 'none',
    width: '100%',
    boxSizing: 'border-box',
},
    buttons: { display: 'flex', justifyContent: 'flex-end', gap: '8px' },

    cancel: {
    padding: '7px 18px',
    background: '#FFFFFF',
    border: '1px solid #D1D5DB',
    borderRadius: '8px',
    color: '#6B7280',
    fontSize: '13px',
    cursor: 'pointer',
},
    confirm: {
    padding: '7px 18px',
    background: '#ECFDF5',
    border: '1px solid #6EE7B7',
    borderRadius: '8px',
    color: '#10B981',
    fontSize: '13px',
    fontWeight: 600,
    cursor: 'pointer',
},
}

const sidebarStyles = {
    wrapper: {
    width: '260px',
    flexShrink: 0,
    borderLeft: '1px solid #E5E7EB',
    background: '#FFFFFF',
    display: 'flex',
    flexDirection: 'column',
    overflowY: 'auto',
},
    header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '12px 14px',
    borderBottom: '1px solid #E5E7EB',
    flexShrink: 0,
},
    zoneName: {
    fontSize: '13px',
    fontWeight: 700,
    color: '#10B981',
    fontFamily: 'monospace',
    letterSpacing: '0.06em',
},
    closeBtn: {
    background: 'none',
    border: 'none',
    color: '#6B7280',
    cursor: 'pointer',
    padding: '2px 4px',
    borderRadius: '4px',
    display: 'flex',
    alignItems: 'center',
},
    section: {
    padding: '12px 14px',
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
    borderBottom: '1px solid #E5E7EB',
},
    sectionLabel: {
    fontSize: '10px',
    fontWeight: 700,
    color: '#6B7280',
    letterSpacing: '0.1em',
},
    empty: {
    fontSize: '11px',
    color: '#6B7280',
    fontFamily: 'monospace',
    padding: '4px 0',
},
    minerRow: {
        borderRadius: '8px',
        padding: '10px 10px',
        display: 'flex',
        flexDirection: 'column',
        gap: '6px',
    },
    minerTop: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '6px',
    },
    minerId: {
        fontSize: '11px',
        fontWeight: 700,
        fontFamily: 'monospace',
    },
    statusPill: {
        fontSize: '9px',
        fontWeight: 700,
        letterSpacing: '0.06em',
        borderRadius: '20px',
        padding: '2px 7px',
    },
    vitalsRow: {
        display: 'flex',
        gap: '6px',
    },
    noVitals: {
    fontSize: '10px',
    color: '#6B7280',
    fontFamily: 'monospace',
},
    vitalChip: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    background: '#F9FAFB',
    borderRadius: '6px',
    padding: '4px 8px',
    flex: 1,
},
    envCard: {
    background: '#F9FAFB',
    borderRadius: '8px',
    padding: '8px 10px',
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
},
    camId: {
    fontSize: '10px',
    color: '#D97706',
    fontFamily: 'monospace',
    fontWeight: 600,
},
    envGrid: {
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gap: '4px',
    },
    envChip: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    background: '#FFFFFF',
    borderRadius: '6px',
    padding: '4px 6px',
},
    chipLabel: {
    fontSize: '9px',
    color: '#6B7280',
    letterSpacing: '0.06em',
    fontWeight: 700,
},
    chipValue: {
        fontSize: '12px',
        fontWeight: 700,
        fontFamily: 'monospace',
    },
}