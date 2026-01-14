
import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import {
    initGoogleCalendar,
    isSignedIn,
    signInToGoogle,
    signOutFromGoogle,
    getGoogleCalendarEvents,
    syncCitaToGoogle,
    deleteGoogleCalendarEvent,
    findGoogleEvent // Import find helper
} from '../lib/googleCalendar'
import {
    ChevronLeft,
    ChevronRight,
    Plus,
    X,
    Calendar as CalendarIcon,
    Clock,
    User,
    Camera,
    Package,
    RefreshCw,
    Check,
    ExternalLink,
    Trash2,
    Save
} from 'lucide-react'
import Swal from 'sweetalert2'
import './Pages.css'

const Calendario = () => {
    const [currentDate, setCurrentDate] = useState(new Date())
    const [citas, setCitas] = useState([])
    const [googleEvents, setGoogleEvents] = useState([])
    const [clientes, setClientes] = useState([])
    const [fotografos, setFotografos] = useState([])
    const [planes, setPlanes] = useState([])
    const [loading, setLoading] = useState(true)
    const [showModal, setShowModal] = useState(false)
    const [googleConnected, setGoogleConnected] = useState(false)
    const [googleLoading, setGoogleLoading] = useState(false)
    const [syncingCita, setSyncingCita] = useState(null)
    const [editingCita, setEditingCita] = useState(null)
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
    }, [currentDate])

    const initGoogle = async () => {
        const initialized = await initGoogleCalendar()
        if (initialized && isSignedIn()) {
            setGoogleConnected(true)
            fetchGoogleEvents()
        }
    }

    const fetchData = async () => {
        try {
            const startOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1)
            const endOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0)

            const { data: citasData } = await supabase
                .from('citas')
                .select(`*, cliente:clientes(nombre), fotografo:fotografos(usuario:usuarios(nombre)), plan:planes(nombre)`)
                .gte('fecha_hora', startOfMonth.toISOString())
                .lte('fecha_hora', endOfMonth.toISOString())

            setCitas(citasData || [])

            const [clientesRes, fotografosRes, planesRes] = await Promise.all([
                supabase.from('clientes').select('id, nombre'),
                supabase.from('fotografos').select('id, usuario:usuarios(nombre)'),
                supabase.from('planes').select('id, nombre').is('plan_padre_id', null)
            ])

            setClientes(clientesRes.data || [])
            setFotografos(fotografosRes.data || [])
            setPlanes(planesRes.data || [])
        } catch (error) {
            console.error('Error fetching data:', error)
        } finally { setLoading(false) }
    }

    const fetchGoogleEvents = async () => {
        if (!isSignedIn()) return

        const startOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1)
        const endOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0)

        const events = await getGoogleCalendarEvents(startOfMonth, endOfMonth)
        setGoogleEvents(events)
    }

    const handleGoogleConnect = async () => {
        setGoogleLoading(true)
        try {
            await signInToGoogle()
            setGoogleConnected(true)
            await fetchGoogleEvents()
        } catch (error) {
            console.error('Error connecting to Google:', error)
            Swal.fire('Error', 'Error al conectar con Google Calendar', 'error')
        } finally { setGoogleLoading(false) }
    }

    const handleGoogleDisconnect = () => {
        signOutFromGoogle()
        setGoogleConnected(false)
        setGoogleEvents([])
    }

    const handleSyncToGoogle = async (cita) => {
        if (!googleConnected) {
            Swal.fire('Info', 'Primero conecta tu cuenta de Google Calendar', 'info')
            return
        }

        setSyncingCita(cita.id)
        try {
            await syncCitaToGoogle(cita, cita.cliente?.nombre, cita.plan?.nombre)
            Swal.fire('Sincronizado', 'Cita sincronizada con Google Calendar', 'success')
            await fetchGoogleEvents()
        } catch (error) {
            Swal.fire('Error', 'Error al sincronizar con Google Calendar', 'error')
        } finally { setSyncingCita(null) }
    }

    const handleSubmit = async (e) => {
        e.preventDefault()
        try {
            const { sincronizar_google, ...citaData } = formData

            let resultCita = null

            if (editingCita) {
                // UPDATE existing
                const { data, error } = await supabase
                    .from('citas')
                    .update({
                        ...citaData,
                        cliente_id: citaData.cliente_id || null,
                        fotografo_id: citaData.fotografo_id || null,
                        vendedor_id: citaData.vendedor_id || null,
                        plan_id: citaData.plan_id || null
                    })
                    .eq('id', editingCita.id)
                    .select(`*, cliente:clientes(nombre), plan:planes(nombre)`)
                    .single()

                if (error) throw error
                resultCita = data
                Swal.fire({
                    icon: 'success',
                    title: 'Actualizada',
                    text: 'La cita ha sido actualizada correctamente',
                    timer: 1500,
                    showConfirmButton: false
                })
            } else {
                // INSERT new
                const { data, error } = await supabase
                    .from('citas')
                    .insert([{
                        ...citaData,
                        cliente_id: citaData.cliente_id || null,
                        fotografo_id: citaData.fotografo_id || null,
                        vendedor_id: citaData.vendedor_id || null,
                        plan_id: citaData.plan_id || null
                    }])
                    .select(`*, cliente:clientes(nombre), plan:planes(nombre)`)
                    .single()

                if (error) throw error
                resultCita = data
                Swal.fire({
                    icon: 'success',
                    title: 'Creada',
                    text: 'La cita ha sido creada correctamente',
                    timer: 1500,
                    showConfirmButton: false
                })
            }

            // Sync to Google if requested
            if (sincronizar_google && googleConnected && resultCita) {
                // Pass original date if available (from editingCita) to help find moved events
                const originalDate = editingCita ? editingCita.fecha_hora : null
                const googleEvent = await syncCitaToGoogle(resultCita, resultCita.cliente?.nombre, resultCita.plan?.nombre, originalDate)

                // Save google_event_id to database if it's new or changed
                if (googleEvent && googleEvent.id) {
                    await supabase
                        .from('citas')
                        .update({ google_event_id: googleEvent.id })
                        .eq('id', resultCita.id)
                }
            }

            setShowModal(false)
            setFormData({ cliente_id: '', fotografo_id: '', vendedor_id: '', plan_id: '', fecha_hora: '', notas: '', sincronizar_google: false })
            fetchData()
            if (googleConnected) fetchGoogleEvents()
        } catch (error) {
            console.error('Error saving cita:', error)
            Swal.fire('Error', 'Error al guardar la cita: ' + error.message, 'error')
        }
    }

    const handleDelete = async () => {
        if (!editingCita) return

        const result = await Swal.fire({
            title: '¿Eliminar cita?',
            text: "No podrás revertir esto",
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#ef4444',
            cancelButtonColor: '#6b7280',
            confirmButtonText: 'Sí, eliminar',
            cancelButtonText: 'Cancelar'
        })

        if (result.isConfirmed) {
            try {
                // Delete from Google Calendar if connected and has ID
                // Delete from Google Calendar if connected
                if (googleConnected) {
                    let eventId = editingCita.google_event_id

                    // If no ID, try to find it first (Smart Delete)
                    if (!eventId) {
                        const foundEvent = await findGoogleEvent(`📸 Sesión: ${editingCita.cliente?.nombre || 'Cliente'}`, editingCita.fecha_hora)
                        if (foundEvent) eventId = foundEvent.id
                    }

                    if (eventId) {
                        try {
                            await deleteGoogleCalendarEvent(eventId)
                        } catch (gError) {
                            console.warn('Could not delete from Google Calendar', gError)
                        }
                    }
                }

                const { error } = await supabase.from('citas').delete().eq('id', editingCita.id)
                if (error) throw error

                Swal.fire({
                    icon: 'success',
                    title: 'Eliminada',
                    text: 'La cita ha sido eliminada.',
                    timer: 1500,
                    showConfirmButton: false
                })
                setShowModal(false)
                fetchData()
            } catch (error) {
                console.error('Error deleting:', error)
                Swal.fire('Error', 'No se pudo eliminar la cita: ' + error.message, 'error')
            }
        }
    }

    const prevMonth = () => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1))
    const nextMonth = () => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1))

    const openNewModal = (date = null, cita = null) => {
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
            const dateStr = date ? `${date.toISOString().split('T')[0]}T10:00` : `${new Date().toISOString().split('T')[0]}T10:00`
            setFormData({ cliente_id: '', fotografo_id: '', vendedor_id: '', plan_id: '', fecha_hora: dateStr, notas: '', sincronizar_google: googleConnected })
        }
        setShowModal(true)
    }

    const getDaysInMonth = () => {
        const year = currentDate.getFullYear()
        const month = currentDate.getMonth()
        const firstDay = new Date(year, month, 1)
        const lastDay = new Date(year, month + 1, 0)
        const daysInMonth = lastDay.getDate()
        const startDayOfWeek = firstDay.getDay()
        const days = []

        const prevMonthLastDay = new Date(year, month, 0).getDate()
        for (let i = startDayOfWeek - 1; i >= 0; i--) {
            days.push({ date: new Date(year, month - 1, prevMonthLastDay - i), isCurrentMonth: false })
        }
        for (let i = 1; i <= daysInMonth; i++) {
            days.push({ date: new Date(year, month, i), isCurrentMonth: true })
        }
        const remainingDays = 42 - days.length
        for (let i = 1; i <= remainingDays; i++) {
            days.push({ date: new Date(year, month + 1, i), isCurrentMonth: false })
        }
        return days
    }

    const getCitasForDay = (date) => citas.filter(cita => new Date(cita.fecha_hora).toDateString() === date.toDateString())

    const getGoogleEventsForDay = (date) => googleEvents.filter(event => {
        const eventDate = new Date(event.start?.dateTime || event.start?.date)
        return eventDate.toDateString() === date.toDateString()
    })

    const isToday = (date) => date.toDateString() === new Date().toDateString()
    const monthNames = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre']
    const dayNames = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']

    if (loading) return <div className="loading-overlay" style={{ position: 'relative', minHeight: '400px', background: 'transparent' }}><div className="spinner"></div></div>

    return (
        <div className="page">
            <div className="page-header">
                <div>
                    <h1 className="page-title">Calendario</h1>
                    <p className="page-subtitle">Visualiza y gestiona las citas del estudio</p>
                </div>
                <div className="page-actions">
                    {googleConnected ? (
                        <button className="btn btn-success btn-sm" onClick={handleGoogleDisconnect}>
                            <Check size={16} />
                            Google Conectado
                        </button>
                    ) : (
                        <button className="btn btn-secondary" onClick={handleGoogleConnect} disabled={googleLoading}>
                            {googleLoading ? <RefreshCw size={16} className="spin" /> : <CalendarIcon size={16} />}
                            Conectar Google Calendar
                        </button>
                    )}
                    <button className="btn btn-primary" onClick={() => openNewModal()}>
                        <Plus size={20} />
                        Nueva Cita
                    </button>
                </div>
            </div>

            {googleConnected && (
                <div className="google-sync-banner">
                    <CalendarIcon size={16} />
                    <span>Sincronizado con Google Calendar • {googleEvents.length} eventos este mes</span>
                    <button className="btn btn-ghost btn-sm" onClick={fetchGoogleEvents}>
                        <RefreshCw size={14} />
                    </button>
                </div>
            )}

            <div className="calendar-container">
                <div className="calendar-header">
                    <h2 className="calendar-title">{monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}</h2>
                    <div className="calendar-nav">
                        <button onClick={prevMonth}><ChevronLeft size={20} /></button>
                        <button onClick={nextMonth}><ChevronRight size={20} /></button>
                    </div>
                </div>

                <div className="calendar-grid">
                    {dayNames.map(day => <div key={day} className="calendar-day-header">{day}</div>)}

                    {getDaysInMonth().map((day, index) => {
                        const dayCitas = getCitasForDay(day.date)
                        const dayGoogleEvents = getGoogleEventsForDay(day.date)
                        return (
                            <div key={index} className={`calendar-day ${!day.isCurrentMonth ? 'other-month' : ''} ${isToday(day.date) ? 'today' : ''}`} onClick={() => openNewModal(day.date)}>
                                <div className="calendar-day-number">{day.date.getDate()}</div>
                                {dayCitas.slice(0, 2).map(cita => (
                                    <div key={cita.id} className={`calendar-event ${cita.estado}`} onClick={(e) => { e.stopPropagation(); openNewModal(null, cita) }}>
                                        {syncingCita === cita.id ? <RefreshCw size={10} className="spin" /> : null}
                                        {cita.cliente?.nombre || 'Sin cliente'}
                                    </div>
                                ))}
                                {dayGoogleEvents.slice(0, 1).map(event => (
                                    <div key={event.id} className="calendar-event google-event">
                                        <ExternalLink size={10} />
                                        {event.summary}
                                    </div>
                                ))}
                                {(dayCitas.length + dayGoogleEvents.length) > 3 && (
                                    <div className="calendar-event more">+{dayCitas.length + dayGoogleEvents.length - 3} más</div>
                                )}
                            </div>
                        )
                    })}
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
                                    <label className="form-label"><CalendarIcon size={16} />Fecha y Hora *</label>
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
                                            <CalendarIcon size={16} />
                                            {editingCita ? 'Actualizar en Google Calendar' : 'Sincronizar con Google Calendar'}
                                        </label>
                                    </div>
                                )}
                            </div>
                            <div className="modal-footer" style={{ justifyContent: editingCita ? 'space-between' : 'flex-end' }}>
                                {editingCita && (
                                    <button type="button" className="btn btn-danger" onClick={handleDelete}>
                                        <Trash2 size={16} /> Eliminar
                                    </button>
                                )}
                                <div style={{ display: 'flex', gap: '8px' }}>
                                    <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancelar</button>
                                    <button type="submit" className="btn btn-primary">
                                        {editingCita ? <><Save size={16} /> Guardar</> : 'Crear Cita'}
                                    </button>
                                </div>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    )
}


export default Calendario
