import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import {
    Search,
    Calendar,
    User,
    Camera,
    Package,
    Clock,
    CheckCircle,
    XCircle,
    Filter,
    Edit2,
    Trash2,
    Save,
    X,
    Plus,
    RefreshCw,
    Check
} from 'lucide-react'
import Swal from 'sweetalert2'
import {
    initGoogleCalendar,
    isSignedIn,
    signInToGoogle,
    syncCitaToGoogle,
    deleteGoogleCalendarEvent,
    getGoogleCalendarEvents,
    findGoogleEvent
} from '../lib/googleCalendar'
import './Pages.css'

const Citas = () => {
    const [citas, setCitas] = useState([])
    const [loading, setLoading] = useState(true)
    const [searchTerm, setSearchTerm] = useState('')
    const [filterStatus, setFilterStatus] = useState('todas')

    // Edit/Create Modal State
    const [showModal, setShowModal] = useState(false)
    const [editingCita, setEditingCita] = useState(null)
    const [clientes, setClientes] = useState([])
    const [fotografos, setFotografos] = useState([])
    const [planes, setPlanes] = useState([])
    const [googleConnected, setGoogleConnected] = useState(false)
    const [formData, setFormData] = useState({
        cliente_id: '',
        fotografo_id: '',
        vendedor_id: '',
        plan_id: '',
        fecha_hora: '',
        notas: '',
        sincronizar_google: false
    })

    useEffect(() => {
        initGoogle()
        fetchData()
    }, [])

    const initGoogle = async () => {
        const initialized = await initGoogleCalendar()
        if (initialized && isSignedIn()) {
            setGoogleConnected(true)
        }
    }

    const fetchData = async () => {
        try {
            setLoading(true)
            const { data, error } = await supabase
                .from('citas')
                .select(`
                  *,
                  cliente:clientes(id, nombre, telefono),
                  fotografo:fotografos(id, usuario:usuarios(nombre)),
                  vendedor:vendedores(id, usuario:usuarios(nombre)),
                  plan:planes(id, nombre, precio)
                `)
                .order('fecha_hora', { ascending: false })

            if (error) throw error
            setCitas(data || [])

            // Fetch dropdown data
            const [clientesRes, fotografosRes, planesRes] = await Promise.all([
                supabase.from('clientes').select('id, nombre'),
                supabase.from('fotografos').select('id, usuario:usuarios(nombre)'),
                supabase.from('planes').select('id, nombre').is('plan_padre_id', null)
            ])

            setClientes(clientesRes.data || [])
            setFotografos(fotografosRes.data || [])
            setPlanes(planesRes.data || [])
        } catch (error) {
            console.error('Error fetching citas:', error)
        } finally {
            setLoading(false)
        }
    }

    const updateStatus = async (id, newStatus) => {
        try {
            const { error } = await supabase
                .from('citas')
                .update({
                    estado: newStatus,
                    actualizado_en: new Date().toISOString()
                })
                .eq('id', id)

            if (error) throw error
            fetchData()

            // Optional: Update Google Event color/title based on status? 
            // For now just keeping strict sync logic.
        } catch (error) {
            console.error('Error updating status:', error)
            Swal.fire('Error', 'Error al actualizar el estado', 'error')
        }
    }

    const handleGoogleConnect = async () => {
        try {
            await signInToGoogle()
            setGoogleConnected(true)
        } catch (error) {
            console.error('Error connecting to Google:', error)
            Swal.fire('Error', 'Error al conectar con Google Calendar', 'error')
        }
    }

    const handleSyncToGoogle = async (cita) => {
        if (!googleConnected) {
            Swal.fire('Info', 'Primero conecta tu cuenta de Google Calendar (desde el Calendario)', 'info')
            return
        }

        try {
            // Pass original date since we are editing/syncing an existing cita
            const originalDate = cita.fecha_hora
            const googleEvent = await syncCitaToGoogle(cita, cita.cliente?.nombre, cita.plan?.nombre, originalDate)

            if (googleEvent && googleEvent.id) {
                await supabase
                    .from('citas')
                    .update({ google_event_id: googleEvent.id })
                    .eq('id', cita.id)
            }

            Swal.fire('Sincronizado', 'Cita sincronizada con Google Calendar', 'success')
            fetchData()
        } catch (error) {
            Swal.fire('Error', 'Error al sincronizar con Google Calendar', 'error')
        }
    }

    const openModal = (cita = null) => {
        if (cita) {
            setEditingCita(cita)
            setFormData({
                cliente_id: cita.cliente_id || '',
                fotografo_id: cita.fotografo_id || '',
                vendedor_id: cita.vendedor_id || '',
                plan_id: cita.plan_id || '',
                fecha_hora: cita.fecha_hora ? new Date(cita.fecha_hora).toISOString().slice(0, 16) : '',
                notas: cita.notas || '',
                sincronizar_google: false
            })
        } else {
            setEditingCita(null)
            const dateStr = `${new Date().toISOString().split('T')[0]}T10:00`
            setFormData({
                cliente_id: '',
                fotografo_id: '',
                vendedor_id: '',
                plan_id: '',
                fecha_hora: dateStr,
                notas: '',
                sincronizar_google: googleConnected
            })
        }
        setShowModal(true)
    }

    const handleSubmit = async (e) => {
        e.preventDefault()
        try {
            const { sincronizar_google, ...citaData } = formData
            let resultCita = null

            if (editingCita) {
                // UPDATE
                const { data, error } = await supabase
                    .from('citas')
                    .update({
                        ...citaData,
                        cliente_id: citaData.cliente_id || null,
                        fotografo_id: citaData.fotografo_id || null,
                        plan_id: citaData.plan_id || null,
                        vendedor_id: citaData.vendedor_id || null
                    })
                    .eq('id', editingCita.id)
                    .select(`*, cliente:clientes(nombre), plan:planes(nombre)`)
                    .single()

                if (error) throw error
                resultCita = data
                Swal.fire({ icon: 'success', title: 'Actualizada', text: 'Cita actualizada', timer: 1500, showConfirmButton: false })
            } else {
                // INSERT
                const { data, error } = await supabase
                    .from('citas')
                    .insert([{
                        ...citaData,
                        cliente_id: citaData.cliente_id || null,
                        fotografo_id: citaData.fotografo_id || null,
                        plan_id: citaData.plan_id || null,
                        vendedor_id: citaData.vendedor_id || null
                    }])
                    .select(`*, cliente:clientes(nombre), plan:planes(nombre)`)
                    .single()

                if (error) throw error
                resultCita = data
                Swal.fire({ icon: 'success', title: 'Creada', text: 'Cita creada', timer: 1500, showConfirmButton: false })
            }

            // Google Sync
            if (sincronizar_google && googleConnected && resultCita) {
                // Pass original date if available (from editingCita) to help find moved events
                const originalDate = editingCita ? editingCita.fecha_hora : null
                const googleEvent = await syncCitaToGoogle(resultCita, resultCita.cliente?.nombre, resultCita.plan?.nombre, originalDate)
                if (googleEvent && googleEvent.id) {
                    await supabase
                        .from('citas')
                        .update({ google_event_id: googleEvent.id })
                        .eq('id', resultCita.id)
                }
            }

            setShowModal(false)
            fetchData()
        } catch (error) {
            console.error('Error saving cita:', error)
            Swal.fire('Error', error.message, 'error')
        }
    }

    const handleDelete = async (cita) => {
        const result = await Swal.fire({
            title: '¿Eliminar cita?',
            text: "Se eliminará permanentemente",
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#ef4444',
            cancelButtonColor: '#6b7280',
            confirmButtonText: 'Sí, eliminar',
            cancelButtonText: 'Cancelar'
        })

        if (!result.isConfirmed) return

        try {
            // Delete from Google Calendar
            // Delete from Google Calendar
            if (googleConnected) {
                let eventId = cita.google_event_id

                // If no ID, try to find it first (Smart Delete)
                if (!eventId) {
                    const foundEvent = await findGoogleEvent(`📸 Sesión: ${cita.cliente?.nombre || 'Cliente'}`, cita.fecha_hora)
                    if (foundEvent) eventId = foundEvent.id
                }

                if (eventId) {
                    try {
                        await deleteGoogleCalendarEvent(eventId)
                    } catch (e) {
                        console.warn('Google delete error:', e)
                    }
                }
            }

            const { error } = await supabase.from('citas').delete().eq('id', cita.id)
            if (error) throw error

            Swal.fire({ icon: 'success', title: 'Eliminada', timer: 1500, showConfirmButton: false })
            fetchData()
        } catch (error) {
            console.error('Error deleting:', error)
            Swal.fire('Error', error.message, 'error')
        }
    }

    const formatDate = (dateString) => {
        const date = new Date(dateString)
        return {
            date: new Intl.DateTimeFormat('es-ES', { day: '2-digit', month: 'short', year: 'numeric' }).format(date),
            time: new Intl.DateTimeFormat('es-ES', { hour: '2-digit', minute: '2-digit' }).format(date)
        }
    }

    const filteredCitas = citas.filter(cita => {
        const matchesSearch =
            cita.cliente?.nombre?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            cita.plan?.nombre?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            cita.fotografo?.usuario?.nombre?.toLowerCase().includes(searchTerm.toLowerCase())
        const matchesFilter = filterStatus === 'todas' || cita.estado === filterStatus
        return matchesSearch && matchesFilter
    })

    if (loading) return <div className="loading-overlay"><div className="spinner"></div></div>

    return (
        <div className="page">
            <div className="page-header">
                <div>
                    <h1 className="page-title">Citas</h1>
                    <p className="page-subtitle">Lista de todas las citas del estudio</p>
                </div>
                <div className="page-actions">
                    {!googleConnected && (
                        <button className="btn btn-secondary btn-sm" onClick={handleGoogleConnect}>
                            <Calendar size={16} /> Conectar Google
                        </button>
                    )}
                    <button className="btn btn-primary" onClick={() => openModal()}>
                        <Plus size={20} /> Nueva Cita
                    </button>
                </div>
            </div>

            <div className="card">
                <div className="card-body">
                    <div className="flex gap-md mb-xl" style={{ flexWrap: 'wrap' }}>
                        <div className="search-input-wrapper" style={{ flex: 1, minWidth: '250px' }}>
                            <Search className="search-icon" size={20} />
                            <input
                                type="text"
                                className="form-input"
                                placeholder="Buscar citas..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                        <div className="flex gap-sm">
                            <select
                                className="form-select"
                                value={filterStatus}
                                onChange={(e) => setFilterStatus(e.target.value)}
                                style={{ minWidth: '150px' }}
                            >
                                <option value="todas">Todas</option>
                                <option value="programada">Programadas</option>
                                <option value="completada">Completadas</option>
                                <option value="cancelada">Canceladas</option>
                            </select>
                        </div>
                    </div>

                    {filteredCitas.length === 0 ? (
                        <div className="empty-state">
                            <div className="empty-state-icon"><Calendar size={32} /></div>
                            <p className="empty-state-title">No hay citas</p>
                            <p className="empty-state-text">No se encontraron citas con los filtros aplicados</p>
                        </div>
                    ) : (
                        <div className="appointment-list">
                            {filteredCitas.map((cita) => {
                                const { date, time } = formatDate(cita.fecha_hora)
                                return (
                                    <div key={cita.id} className="appointment-item">
                                        <div className="appointment-time">
                                            <span className="appointment-time-hour">{time}</span>
                                            <span className="appointment-time-date">{date}</span>
                                        </div>
                                        <div className="appointment-info">
                                            <h4 className="appointment-title">
                                                {cita.cliente?.nombre || 'Cliente no asignado'}
                                            </h4>
                                            <div className="appointment-details">
                                                <span><Package size={14} />{cita.plan?.nombre || 'Sin plan'}</span>
                                                <span><Camera size={14} />{cita.fotografo?.usuario?.nombre || 'Sin fotógrafo'}</span>
                                                {cita.cliente?.telefono && <span><User size={14} />{cita.cliente.telefono}</span>}
                                                {cita.google_event_id && <span className="text-success" title="Sincronizado con Google"><CheckCircle size={12} /> Google</span>}
                                            </div>
                                            {cita.notas && (
                                                <p className="text-sm text-secondary" style={{ marginTop: 'var(--spacing-sm)' }}>
                                                    {cita.notas}
                                                </p>
                                            )}
                                        </div>
                                        <div className="appointment-actions" style={{ flexDirection: 'row', alignItems: 'center' }}>
                                            <select
                                                className="status-select"
                                                value={cita.estado}
                                                onChange={(e) => updateStatus(cita.id, e.target.value)}
                                                style={{ marginRight: '8px' }}
                                            >
                                                <option value="programada">📅</option>
                                                <option value="completada">✅</option>
                                                <option value="cancelada">❌</option>
                                            </select>
                                            <button className="btn btn-ghost btn-icon" onClick={() => openModal(cita)} title="Editar">
                                                <Edit2 size={16} />
                                            </button>
                                            <button className="btn btn-ghost btn-icon" onClick={() => handleDelete(cita)} title="Eliminar">
                                                <Trash2 size={16} />
                                            </button>
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                    )}
                </div>
            </div>

            {showModal && (
                <div className="modal-overlay" onClick={() => setShowModal(false)}>
                    <div className="modal" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3 className="modal-title">{editingCita ? 'Editar Cita' : 'Nueva Cita'}</h3>
                            <button className="btn btn-ghost btn-icon" onClick={() => setShowModal(false)}><X size={20} /></button>
                        </div>
                        <form onSubmit={handleSubmit}>
                            <div className="modal-body">
                                <div className="form-group">
                                    <label className="form-label"><Calendar size={16} />Fecha y Hora *</label>
                                    <input type="datetime-local" className="form-input" value={formData.fecha_hora} onChange={(e) => setFormData({ ...formData, fecha_hora: e.target.value })} required />
                                </div>
                                <div className="form-group">
                                    <label className="form-label"><User size={16} />Cliente</label>
                                    <select className="form-select" value={formData.cliente_id} onChange={(e) => setFormData({ ...formData, cliente_id: e.target.value })}>
                                        <option value="">Seleccionar cliente</option>
                                        {clientes.map(c => <option key={c.id} value={c.id}>{c.nombre}</option>)}
                                    </select>
                                </div>
                                <div className="form-group">
                                    <label className="form-label"><Camera size={16} />Fotógrafo</label>
                                    <select className="form-select" value={formData.fotografo_id} onChange={(e) => setFormData({ ...formData, fotografo_id: e.target.value })}>
                                        <option value="">Seleccionar fotógrafo</option>
                                        {fotografos.map(f => <option key={f.id} value={f.id}>{f.usuario?.nombre || 'Sin nombre'}</option>)}
                                    </select>
                                </div>
                                <div className="form-group">
                                    <label className="form-label"><Package size={16} />Plan</label>
                                    <select className="form-select" value={formData.plan_id} onChange={(e) => setFormData({ ...formData, plan_id: e.target.value })}>
                                        <option value="">Seleccionar plan</option>
                                        {planes.map(p => <option key={p.id} value={p.id}>{p.nombre}</option>)}
                                    </select>
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Notas</label>
                                    <textarea className="form-textarea" value={formData.notas} onChange={(e) => setFormData({ ...formData, notas: e.target.value })} placeholder="Notas adicionales..." />
                                </div>
                                {googleConnected && (
                                    <div className="form-group">
                                        {editingCita && (
                                            <button type="button" className="btn btn-sm btn-outline-primary w-full mb-3" onClick={() => handleSyncToGoogle(editingCita)}>
                                                <RefreshCw size={14} /> Sincronizar ahora con Google
                                            </button>
                                        )}
                                        <label className="checkbox-label">
                                            <input type="checkbox" checked={formData.sincronizar_google} onChange={(e) => setFormData({ ...formData, sincronizar_google: e.target.checked })} />
                                            <Calendar size={16} />
                                            {editingCita ? 'Actualizar en Google Calendar' : 'Sincronizar con Google Calendar'}
                                        </label>
                                    </div>
                                )}
                            </div>
                            <div className="modal-footer">
                                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancelar</button>
                                <button type="submit" className="btn btn-primary">
                                    {editingCita ? <><Save size={16} /> Guardar</> : 'Crear Cita'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    )
}

export default Citas
