import { useEffect, useState } from 'react'
import { X, Plus, Check, Pencil, Trash2 } from 'lucide-react'
import {
    getAllThresholds,
    createThreshold,
    updateThreshold,
    deleteThreshold,
} from '../services/api'

const OPERATORS  = ['GT', 'LT', 'GTE', 'LTE', 'EQ']
const SEVERITIES = ['CRITICAL', 'WARNING', 'INFO']
const SENSOR_TYPES = ['TELEMETRY', 'CAMERA_SENSOR', 'GENERIC_SENSOR']

const SEV_COLORS = {
    CRITICAL: '#DC2626',
    WARNING:  '#D97706',
    INFO:     '#10B981',
}
const EMPTY_FORM = {
    sensorType:     'TELEMETRY',
    fieldName:      '',
    operator:       'GT',
    thresholdValue: '',
    severity:       'WARNING',
    message:        '',
}

export default function ThresholdPanel({ onClose }) {
    const [rows, setRows]         = useState([])
    const [loading, setLoading]   = useState(true)
    const [error, setError]       = useState(null)

    const [editId, setEditId]     = useState(null)
    const [editDraft, setEditDraft] = useState({})

    const [showAdd, setShowAdd]   = useState(false)
    const [addDraft, setAddDraft] = useState(EMPTY_FORM)

    const [confirmId, setConfirmId] = useState(null)
    const [saving, setSaving]     = useState(false)

    const load = async () => {
        try {
            setLoading(true)
            setError(null)
            const res = await getAllThresholds()
            setRows(res.data)
        } catch {
            setError('Failed to load thresholds.')
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => { load() }, [])

    // ── Edit helpers ──────────────────────────────────────────
    const startEdit = (row) => {
        setEditId(row.id)
        setEditDraft({ ...row })
        setShowAdd(false)
    }

    const cancelEdit = () => { setEditId(null); setEditDraft({}) }

    const saveEdit = async () => {
        if (!editDraft.fieldName.trim()) return
        try {
            setSaving(true)
            await updateThreshold(editId, editDraft)
            await load()
            cancelEdit()
        } catch {
            setError('Failed to save changes.')
        } finally {
            setSaving(false)
        }
    }

    // ── Add helpers ───────────────────────────────────────────
    const saveAdd = async () => {
        if (!addDraft.fieldName.trim() || addDraft.thresholdValue === '') return
        try {
            setSaving(true)
            await createThreshold({
                ...addDraft,
                thresholdValue: parseFloat(addDraft.thresholdValue),
            })
            await load()
            setShowAdd(false)
            setAddDraft(EMPTY_FORM)
        } catch {
            setError('Failed to create threshold.')
        } finally {
            setSaving(false)
        }
    }

    // ── Delete helpers ────────────────────────────────────────
    const confirmDelete = async () => {
        try {
            setSaving(true)
            await deleteThreshold(confirmId)
            await load()
            setConfirmId(null)
        } catch {
            setError('Failed to delete threshold.')
        } finally {
            setSaving(false)
        }
    }

    return (
        <>
            {/* Backdrop */}
            <div style={styles.backdrop} onClick={onClose} />

            {/* Panel */}
            <div style={styles.panel}>
                {/* Header */}
                <div style={styles.panelHeader}>
                    <div>
                        <span style={styles.panelTitle}>Alert Thresholds</span>
                        <span style={styles.panelSub}>
                            {rows.length} rule{rows.length !== 1 ? 's' : ''} active
                        </span>
                    </div>
                    <div style={styles.headerActions}>
                        <button
                            style={{
                                ...styles.addBtn,
                                background: showAdd ? '#DBEAFE' : '#EFF6FF',
                                border: `1px solid ${showAdd ? '#60A5FA' : '#BFDBFE'}`,
                            }}
                            onClick={() => { setShowAdd((v) => !v); setEditId(null) }}
                        >
                            {showAdd
                                ? <><X size={13} strokeWidth={2.2} /> Cancel</>
                                : <><Plus size={13} strokeWidth={2.2} /> Add Rule</>
                            }
                        </button>
                        <button style={styles.closeBtn} onClick={onClose}>
                            <X size={14} strokeWidth={2.2} />
                        </button>
                    </div>
                </div>

                {/* Error banner */}
                {error && (
                    <div style={styles.errorBanner}>
                        {error}
                        <button style={styles.errorClose} onClick={() => setError(null)}>
                            <X size={12} strokeWidth={2.2} />
                        </button>
                    </div>
                )}

                {/* Add form */}
                {showAdd && (
                    <div style={styles.addForm}>
                        <span style={styles.addFormLabel}>NEW RULE</span>
                        <div style={styles.formGrid}>
                            <FormSelect
                                label="Sensor Type"
                                value={addDraft.sensorType}
                                options={SENSOR_TYPES}
                                onChange={(v) => setAddDraft((d) => ({ ...d, sensorType: v }))}
                            />
                            <FormInput
                                label="Field Name"
                                value={addDraft.fieldName}
                                placeholder="e.g. heartRate"
                                onChange={(v) => setAddDraft((d) => ({ ...d, fieldName: v }))}
                            />
                            <FormSelect
                                label="Operator"
                                value={addDraft.operator}
                                options={OPERATORS}
                                onChange={(v) => setAddDraft((d) => ({ ...d, operator: v }))}
                            />
                            <FormInput
                                label="Value"
                                value={addDraft.thresholdValue}
                                placeholder="e.g. 90"
                                type="number"
                                onChange={(v) => setAddDraft((d) => ({ ...d, thresholdValue: v }))}
                            />
                            <FormSelect
                                label="Severity"
                                value={addDraft.severity}
                                options={SEVERITIES}
                                onChange={(v) => setAddDraft((d) => ({ ...d, severity: v }))}
                            />
                            <div style={{ gridColumn: '1 / -1' }}>
                                <FormInput
                                    label="Message"
                                    value={addDraft.message}
                                    placeholder="e.g. Heart rate too low: {value} bpm"
                                    onChange={(v) => setAddDraft((d) => ({ ...d, message: v }))}
                                />
                            </div>
                        </div>
                        <div style={styles.formActions}>
                            <button
                                style={styles.saveBtn}
                                onClick={saveAdd}
                                disabled={saving || !addDraft.fieldName.trim() || addDraft.thresholdValue === ''}
                            >
                                {saving ? 'Saving…' : 'Save Rule'}
                            </button>
                        </div>
                    </div>
                )}

                {/* Table */}
                <div style={styles.tableWrap}>
                    {loading ? (
                        <div style={styles.placeholder}>Loading thresholds…</div>
                    ) : rows.length === 0 ? (
                        <div style={styles.placeholder}>No thresholds defined. Add a rule above.</div>
                    ) : (
                        <table style={styles.table}>
                            <thead>
                            <tr>
                                {['Sensor Type', 'Field', 'Op', 'Value', 'Severity', 'Message', ''].map((h) => (
                                    <th key={h} style={styles.th}>{h}</th>
                                ))}
                            </tr>
                            </thead>
                            <tbody>
                            {rows.map((row) =>
                                editId === row.id
                                    ? <EditRow
                                        key={row.id}
                                        draft={editDraft}
                                        setDraft={setEditDraft}
                                        onSave={saveEdit}
                                        onCancel={cancelEdit}
                                        saving={saving}
                                    />
                                    : <ViewRow
                                        key={row.id}
                                        row={row}
                                        confirmId={confirmId}
                                        onEdit={() => startEdit(row)}
                                        onDeleteRequest={() => setConfirmId(row.id)}
                                        onDeleteCancel={() => setConfirmId(null)}
                                        onDeleteConfirm={confirmDelete}
                                        saving={saving}
                                    />
                            )}
                            </tbody>
                        </table>
                    )}
                </div>
            </div>
        </>
    )
}

// ── View Row ──────────────────────────────────────────────────
function ViewRow({ row, confirmId, onEdit, onDeleteRequest, onDeleteCancel, onDeleteConfirm, saving }) {
    const isConfirming = confirmId === row.id
    const sevColor = SEV_COLORS[row.severity] || '#94a3b8'

    return (
        <tr style={styles.tr}>
            <td style={styles.td}>
                <span style={styles.typeTag}>{row.sensorType}</span>
            </td>
            <td style={{ ...styles.td, fontFamily: 'monospace', color: '#111827' }}>
                {row.fieldName}
            </td>
            <td style={{ ...styles.td, fontFamily: 'monospace', color: '#2563EB', fontWeight: 700 }}>
                {row.operator}
            </td>
            <td style={{ ...styles.td, color: '#111827', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
                {row.thresholdValue}
            </td>
            <td style={styles.td}>
                <span style={{ ...styles.sevBadge, color: sevColor, borderColor: sevColor + '44', background: sevColor + '15' }}>
                    {row.severity}
                </span>
            </td>
            <td style={{ ...styles.td, color: '#6B7280', fontSize: '11px', maxWidth: '180px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {row.message}
            </td>
            <td style={{ ...styles.td, whiteSpace: 'nowrap' }}>
                {isConfirming ? (
                    <div style={styles.confirmWrap}>
                        <span style={styles.confirmText}>Delete?</span>
                        <button style={styles.confirmYes} onClick={onDeleteConfirm} disabled={saving}>Yes</button>
                        <button style={styles.confirmNo}  onClick={onDeleteCancel}>No</button>
                    </div>
                ) : (
                    <div style={styles.rowActions}>
                        <button style={styles.editRowBtn} onClick={onEdit} title="Edit rule">
                            <Pencil size={12} strokeWidth={2} />
                        </button>
                        <button style={styles.delRowBtn} onClick={onDeleteRequest} title="Delete rule">
                            <Trash2 size={12} strokeWidth={2} />
                        </button>
                    </div>
                )}
            </td>
        </tr>
    )
}

// ── Edit Row ──────────────────────────────────────────────────
function EditRow({ draft, setDraft, onSave, onCancel, saving }) {
    const set = (key) => (v) => setDraft((d) => ({ ...d, [key]: v }))

    return (
        <tr style={{ ...styles.tr, background: '#EFF6FF' }}>
            <td style={styles.td}>
                <InlineSelect value={draft.sensorType}   options={SENSOR_TYPES} onChange={set('sensorType')} />
            </td>
            <td style={styles.td}>
                <InlineInput  value={draft.fieldName}    onChange={set('fieldName')}    placeholder="fieldName" />
            </td>
            <td style={styles.td}>
                <InlineSelect value={draft.operator}     options={OPERATORS}   onChange={set('operator')} />
            </td>
            <td style={styles.td}>
                <InlineInput  value={draft.thresholdValue} onChange={set('thresholdValue')} placeholder="0" type="number" width="70px" />
            </td>
            <td style={styles.td}>
                <InlineSelect value={draft.severity}     options={SEVERITIES}  onChange={set('severity')} />
            </td>
            <td style={styles.td}>
                <InlineInput  value={draft.message}      onChange={set('message')}      placeholder="message" width="160px" />
            </td>
            <td style={{ ...styles.td, whiteSpace: 'nowrap' }}>
                <div style={styles.rowActions}>
                    <button style={styles.saveRowBtn} onClick={onSave} disabled={saving} title="Save">
                        <Check size={13} strokeWidth={2.5} />
                    </button>
                    <button style={styles.cancelRowBtn} onClick={onCancel} title="Cancel">
                        <X size={12} strokeWidth={2} />
                    </button>
                </div>
            </td>
        </tr>
    )
}

// ── Tiny form primitives ──────────────────────────────────────
function FormSelect({ label, value, options, onChange }) {
    return (
        <label style={styles.fieldWrap}>
            <span style={styles.fieldLabel}>{label}</span>
            <select style={styles.fieldSelect} value={value} onChange={(e) => onChange(e.target.value)}>
                {options.map((o) => <option key={o} value={o}>{o}</option>)}
            </select>
        </label>
    )
}

function FormInput({ label, value, placeholder, onChange, type = 'text' }) {
    return (
        <label style={styles.fieldWrap}>
            <span style={styles.fieldLabel}>{label}</span>
            <input
                style={styles.fieldInput}
                type={type}
                value={value}
                placeholder={placeholder}
                onChange={(e) => onChange(e.target.value)}
            />
        </label>
    )
}

function InlineSelect({ value, options, onChange }) {
    return (
        <select style={styles.inlineSelect} value={value} onChange={(e) => onChange(e.target.value)}>
            {options.map((o) => <option key={o} value={o}>{o}</option>)}
        </select>
    )
}

function InlineInput({ value, onChange, placeholder, type = 'text', width = '100px' }) {
    return (
        <input
            style={{ ...styles.inlineInput, width }}
            type={type}
            value={value}
            placeholder={placeholder}
            onChange={(e) => onChange(e.target.value)}
        />
    )
}

// ── Styles ────────────────────────────────────────────────────
const styles = {
    backdrop: {
        position: 'fixed',
        inset: 0,
        background: 'rgba(17,24,39,0.45)',
        zIndex: 200,
    },
    panel: {
        position: 'fixed',
        top: 0,
        right: 0,
        width: '860px',
        maxWidth: '95vw',
        height: '100vh',
        background: '#FFFFFF',
        borderLeft: '1px solid #E5E7EB',
        zIndex: 201,
        display: 'flex',
        flexDirection: 'column',
        boxShadow: '-8px 0 32px rgba(0,0,0,0.12)',
        overflow: 'hidden',
    },
    panelHeader: {
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'space-between',
        padding: '16px 20px 13px',
        borderBottom: '1px solid #E5E7EB',
        flexShrink: 0,
    },
    panelTitle: {
        display: 'block',
        fontSize: '15px',
        fontWeight: 700,
        color: '#111827',
    },
    panelSub: {
        display: 'block',
        fontSize: '11px',
        color: '#6B7280',
        marginTop: '3px',
        fontVariantNumeric: 'tabular-nums',
    },
    headerActions: {
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
    },
    addBtn: {
        display: 'flex',
        alignItems: 'center',
        gap: '6px',
        fontSize: '12px',
        fontWeight: 600,
        color: '#2563EB',
        cursor: 'pointer',
        padding: '6px 12px',
        borderRadius: '7px',
        letterSpacing: '0.02em',
    },
    closeBtn: {
        background: 'none',
        border: '1px solid #D1D5DB',
        color: '#6B7280',
        cursor: 'pointer',
        width: '28px',
        height: '28px',
        borderRadius: '6px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
    },
    errorBanner: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        background: '#FEF2F2',
        border: '1px solid #FEE2E2',
        color: '#DC2626',
        fontSize: '12px',
        padding: '7px 14px',
        margin: '10px 20px 0',
        borderRadius: '7px',
        flexShrink: 0,
    },
    errorClose: {
        background: 'none',
        border: 'none',
        color: '#DC2626',
        cursor: 'pointer',
        display: 'flex',
        alignItems: 'center',
    },
    addForm: {
        padding: '13px 20px',
        borderBottom: '1px solid #E5E7EB',
        background: '#F9FAFB',
        flexShrink: 0,
    },
    addFormLabel: {
    display: 'block',
    fontSize: '10px',
    fontWeight: 700,
    color: '#2563EB',
    letterSpacing: '0.1em',
    marginBottom: '10px',
    },
    formGrid: {
        display: 'grid',
        gridTemplateColumns: 'repeat(5, 1fr)',
        gap: '8px',
    },
    formActions: {
        display: 'flex',
        justifyContent: 'flex-end',
        marginTop: '10px',
    },
    saveBtn: {
        background: '#2563EB',
        border: '1px solid #2563EB',
        color: '#FFFFFF',
        fontSize: '12px',
        fontWeight: 600,
        cursor: 'pointer',
        padding: '7px 18px',
        borderRadius: '7px',
        letterSpacing: '0.03em',
    },
    fieldWrap: {
        display: 'flex',
        flexDirection: 'column',
        gap: '4px',
        cursor: 'default',
    },
    fieldLabel: {
    fontSize: '10px',
    color: '#6B7280',
    fontWeight: 600,
    letterSpacing: '0.06em',
    textTransform: 'uppercase',
},
    fieldInput: {
    background: '#FFFFFF',
    border: '1px solid #D1D5DB',
    color: '#111827',
    fontSize: '12px',
    padding: '6px 9px',
    borderRadius: '6px',
    outline: 'none',
    width: '100%',
    boxSizing: 'border-box',
    fontFamily: 'monospace',
},
    fieldSelect: {
    background: '#FFFFFF',
    border: '1px solid #D1D5DB',
    color: '#111827',
    fontSize: '12px',
    padding: '6px 9px',
    borderRadius: '6px',
    outline: 'none',
    width: '100%',
    cursor: 'pointer',
},
    tableWrap: {
        flex: 1,
        overflow: 'auto',
        padding: '0 20px 20px',
        marginTop: '4px',
    },
    table: {
        width: '100%',
        borderCollapse: 'collapse',
        fontSize: '12px',
        marginTop: '6px',
    },
    th: {
    textAlign: 'left',
    padding: '7px 9px',
    fontSize: '10px',
    fontWeight: 700,
    color: '#6B7280',
    letterSpacing: '0.08em',
    textTransform: 'uppercase',
    borderBottom: '1px solid #E5E7EB',
    position: 'sticky',
    top: 0,
    background: '#F9FAFB',
    zIndex: 1,
},
    tr: {
    borderBottom: '1px solid #F3F4F6',
    transition: 'background 0.1s',
},
    td: {
    padding: '7px 9px',
    verticalAlign: 'middle',
},
    typeTag: {
    display: 'inline-block',
    fontSize: '10px',
    fontWeight: 700,
    color: '#2563EB',
    background: '#EFF6FF',
    border: '1px solid #BFDBFE',
    borderRadius: '4px',
    padding: '2px 7px',
    letterSpacing: '0.04em',
    fontFamily: 'monospace',
},
    sevBadge: {
        display: 'inline-block',
        fontSize: '10px',
        fontWeight: 700,
        border: '1px solid',
        borderRadius: '20px',
        padding: '2px 8px',
        letterSpacing: '0.05em',
    },
    rowActions: {
        display: 'flex',
        gap: '5px',
        alignItems: 'center',
    },
    editRowBtn: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: '#EFF6FF',
    border: '1px solid #BFDBFE',
    color: '#2563EB',
    cursor: 'pointer',
    width: '26px',
    height: '26px',
    borderRadius: '6px',
},
    delRowBtn: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: '#FFFFFF',
    border: '1px solid #D1D5DB',
    color: '#6B7280',
    cursor: 'pointer',
    width: '26px',
    height: '26px',
    borderRadius: '6px',
},
    saveRowBtn: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: '#10B981',
    border: '1px solid #10B981',
    color: '#FFFFFF',
    cursor: 'pointer',
    width: '26px',
    height: '26px',
    borderRadius: '6px',
},
    cancelRowBtn: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: '#FFFFFF',
    border: '1px solid #D1D5DB',
    color: '#6B7280',
    cursor: 'pointer',
    width: '26px',
    height: '26px',
    borderRadius: '6px',
},
    confirmWrap: {
        display: 'flex',
        alignItems: 'center',
        gap: '6px',
    },
    confirmText: {
    fontSize: '11px',
    color: '#DC2626',
    fontWeight: 600,
},
    confirmYes: {
    background: '#FEE2E2',
    border: '1px solid #FCA5A5',
    color: '#DC2626',
    fontSize: '11px',
    fontWeight: 700,
    cursor: 'pointer',
    padding: '3px 10px',
    borderRadius: '6px',
},
    confirmNo: {
    background: '#FFFFFF',
    border: '1px solid #D1D5DB',
    color: '#6B7280',
    fontSize: '11px',
    cursor: 'pointer',
    padding: '3px 8px',
    borderRadius: '6px',
},
    inlineSelect: {
    background: '#FFFFFF',
    border: '1px solid #D1D5DB',
    color: '#111827',
    fontSize: '11px',
    padding: '4px 6px',
    borderRadius: '5px',
    outline: 'none',
    cursor: 'pointer',
    maxWidth: '130px',
},
    inlineSelect: {
    background: '#FFFFFF',
    border: '1px solid #D1D5DB',
    color: '#111827',
    fontSize: '11px',
    padding: '4px 6px',
    borderRadius: '5px',
    outline: 'none',
    cursor: 'pointer',
    maxWidth: '130px',
},
inlineInput: {
    background: '#FFFFFF',
    border: '1px solid #D1D5DB',
    color: '#111827',
    fontSize: '11px',
    padding: '4px 6px',
    borderRadius: '5px',
    outline: 'none',
    fontFamily: 'monospace',
},
    placeholder: {
    padding: '48px 0',
    textAlign: 'center',
    fontSize: '12px',
    color: '#6B7280',
    fontFamily: 'monospace',
},
    footer: {
    padding: '13px 20px',
    borderTop: '1px solid #E5E7EB',
    background: '#F9FAFB',
    flexShrink: 0,
    display: 'flex',
    justifyContent: 'flex-end',
    gap: '8px',
    }
}
