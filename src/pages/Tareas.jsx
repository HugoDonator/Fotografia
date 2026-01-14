import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { Plus, X, Check, Clock, User, Calendar } from 'lucide-react'
import './Pages.css'

const Tareas = () => {
    const { userData } = useAuth()
    const [tareas, setTareas] = useState([])
    const [usuarios, setUsuarios] = useState([])
    const [loading, setLoading] = useState(true)
    const [showModal, setShowModal] = useState(false)
    const [formData, setFormData] = useState({ titulo: '', descripcion: '', asignado_a: '', fecha_vencimiento: '' })

    useEffect(() => { fetchData() }, [])

    const fetchData = async () => {
        try {
            const [tareasRes, usersRes] = await Promise.all([
                supabase.from('tareas').select('*, asignado:usuarios(nombre)').order('creado_en', { ascending: false }),
                supabase.from('usuarios').select('id, nombre')
            ])
            setTareas(tareasRes.data || [])
            setUsuarios(usersRes.data || [])
        } catch (error) { console.error('Error:', error) }
        finally { setLoading(false) }
    }

    const handleSubmit = async (e) => {
        e.preventDefault()
        try {
            const { error } = await supabase.from('tareas').insert([{
                ...formData, asignado_a: formData.asignado_a || null, fecha_vencimiento: formData.fecha_vencimiento || null
            }])
            if (error) throw error
            setShowModal(false)
            setFormData({ titulo: '', descripcion: '', asignado_a: '', fecha_vencimiento: '' })
            fetchData()
        } catch (error) { alert('Error al crear tarea') }
    }

    const toggleStatus = async (tarea) => {
        const newStatus = tarea.estado === 'completada' ? 'pendiente' : 'completada'
        try {
            await supabase.from('tareas').update({ estado: newStatus }).eq('id', tarea.id)
            fetchData()
        } catch (error) { alert('Error') }
    }

    if (loading) return <div className="loading-overlay" style={{ position: 'relative', minHeight: '400px', background: 'transparent' }}><div className="spinner"></div></div>

    return (
        <div className="page">
            <div className="page-header">
                <div><h1 className="page-title">Tareas</h1><p className="page-subtitle">Gestiona las tareas del equipo</p></div>
                <button className="btn btn-primary" onClick={() => setShowModal(true)}><Plus size={20} />Nueva Tarea</button>
            </div>

            <div className="card"><div className="card-body">
                {tareas.length === 0 ? (
                    <div className="empty-state"><div className="empty-state-icon"><Check size={32} /></div><p className="empty-state-title">No hay tareas</p></div>
                ) : (
                    <div>
                        {tareas.map((tarea) => (
                            <div key={tarea.id} className={`task-item ${tarea.estado === 'completada' ? 'completed' : ''}`}>
                                <div className={`task-checkbox ${tarea.estado === 'completada' ? 'checked' : ''}`} onClick={() => toggleStatus(tarea)}>
                                    {tarea.estado === 'completada' && <Check size={14} />}
                                </div>
                                <div className="task-content">
                                    <h4 className="task-title">{tarea.titulo}</h4>
                                    {tarea.descripcion && <p className="text-sm text-secondary">{tarea.descripcion}</p>}
                                    <div className="task-meta">
                                        {tarea.asignado && <span><User size={12} />{tarea.asignado.nombre}</span>}
                                        {tarea.fecha_vencimiento && <span><Calendar size={12} />{new Date(tarea.fecha_vencimiento).toLocaleDateString()}</span>}
                                        <span className={`badge ${tarea.estado === 'completada' ? 'badge-success' : 'badge-warning'}`}>{tarea.estado}</span>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div></div>

            {showModal && (
                <div className="modal-overlay" onClick={() => setShowModal(false)}>
                    <div className="modal" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header"><h3 className="modal-title">Nueva Tarea</h3><button className="btn btn-ghost btn-icon" onClick={() => setShowModal(false)}><X size={20} /></button></div>
                        <form onSubmit={handleSubmit}><div className="modal-body">
                            <div className="form-group"><label className="form-label">Título *</label><input type="text" className="form-input" value={formData.titulo} onChange={(e) => setFormData({ ...formData, titulo: e.target.value })} required /></div>
                            <div className="form-group"><label className="form-label">Descripción</label><textarea className="form-textarea" value={formData.descripcion} onChange={(e) => setFormData({ ...formData, descripcion: e.target.value })} /></div>
                            <div className="form-group"><label className="form-label">Asignar a</label><select className="form-select" value={formData.asignado_a} onChange={(e) => setFormData({ ...formData, asignado_a: e.target.value })}><option value="">Seleccionar</option>{usuarios.map(u => <option key={u.id} value={u.id}>{u.nombre}</option>)}</select></div>
                            <div className="form-group"><label className="form-label">Fecha límite</label><input type="date" className="form-input" value={formData.fecha_vencimiento} onChange={(e) => setFormData({ ...formData, fecha_vencimiento: e.target.value })} /></div>
                        </div><div className="modal-footer"><button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancelar</button><button type="submit" className="btn btn-primary">Crear</button></div></form>
                    </div>
                </div>
            )}
        </div>
    )
}

export default Tareas
