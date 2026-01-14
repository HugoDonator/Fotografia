import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import {
    Plus,
    Search,
    Edit2,
    Trash2,
    X,
    Camera,
    User
} from 'lucide-react'
import './Pages.css'

const Fotografos = () => {
    const [fotografos, setFotografos] = useState([])
    const [usuarios, setUsuarios] = useState([])
    const [loading, setLoading] = useState(true)
    const [searchTerm, setSearchTerm] = useState('')
    const [showModal, setShowModal] = useState(false)
    const [editingFotografo, setEditingFotografo] = useState(null)
    const [formData, setFormData] = useState({
        usuario_id: '',
        especialidad: ''
    })

    useEffect(() => {
        fetchData()
    }, [])

    const fetchData = async () => {
        try {
            // Fetch fotografos with user info
            const { data: fotografosData, error: fError } = await supabase
                .from('fotografos')
                .select(`
          *,
          usuario:usuarios(id, nombre, correo)
        `)
                .order('creado_en', { ascending: false })

            if (fError) throw fError

            // Fetch users with fotografo role who aren't already fotografos
            const { data: usuariosData, error: uError } = await supabase
                .from('usuarios')
                .select('id, nombre, correo')
                .eq('rol', 'fotografo')

            if (uError) throw uError

            setFotografos(fotografosData || [])
            setUsuarios(usuariosData || [])
        } catch (error) {
            console.error('Error fetching data:', error)
        } finally {
            setLoading(false)
        }
    }

    const handleSubmit = async (e) => {
        e.preventDefault()
        try {
            if (editingFotografo) {
                const { error } = await supabase
                    .from('fotografos')
                    .update({
                        especialidad: formData.especialidad,
                        actualizado_en: new Date().toISOString()
                    })
                    .eq('id', editingFotografo.id)

                if (error) throw error
            } else {
                const { error } = await supabase
                    .from('fotografos')
                    .insert([formData])

                if (error) throw error
            }

            setShowModal(false)
            setEditingFotografo(null)
            setFormData({ usuario_id: '', especialidad: '' })
            fetchData()
        } catch (error) {
            console.error('Error saving fotografo:', error)
            alert('Error al guardar el fotógrafo')
        }
    }

    const handleEdit = (fotografo) => {
        setEditingFotografo(fotografo)
        setFormData({
            usuario_id: fotografo.usuario_id,
            especialidad: fotografo.especialidad || ''
        })
        setShowModal(true)
    }

    const handleDelete = async (id) => {
        if (!confirm('¿Estás seguro de eliminar este fotógrafo?')) return

        try {
            const { error } = await supabase
                .from('fotografos')
                .delete()
                .eq('id', id)

            if (error) throw error
            fetchData()
        } catch (error) {
            console.error('Error deleting fotografo:', error)
            alert('Error al eliminar el fotógrafo')
        }
    }

    const openNewModal = () => {
        setEditingFotografo(null)
        setFormData({ usuario_id: '', especialidad: '' })
        setShowModal(true)
    }

    const filteredFotografos = fotografos.filter(f =>
        f.usuario?.nombre?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        f.especialidad?.toLowerCase().includes(searchTerm.toLowerCase())
    )

    // Get available users (not already assigned as fotografos)
    const assignedUserIds = fotografos.map(f => f.usuario_id)
    const availableUsers = usuarios.filter(u =>
        !assignedUserIds.includes(u.id) || u.id === editingFotografo?.usuario_id
    )

    if (loading) {
        return (
            <div className="loading-overlay" style={{ position: 'relative', minHeight: '400px', background: 'transparent' }}>
                <div className="spinner"></div>
            </div>
        )
    }

    return (
        <div className="page">
            <div className="page-header">
                <div>
                    <h1 className="page-title">Fotógrafos</h1>
                    <p className="page-subtitle">Gestiona el equipo de fotógrafos</p>
                </div>
                <div className="page-actions">
                    <button className="btn btn-primary" onClick={openNewModal}>
                        <Plus size={20} />
                        Nuevo Fotógrafo
                    </button>
                </div>
            </div>

            <div className="card">
                <div className="card-body">
                    <div className="search-bar">
                        <div className="search-input-wrapper">
                            <Search className="search-icon" size={20} />
                            <input
                                type="text"
                                className="form-input"
                                placeholder="Buscar fotógrafos..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                    </div>

                    {filteredFotografos.length === 0 ? (
                        <div className="empty-state">
                            <div className="empty-state-icon">
                                <Camera size={32} />
                            </div>
                            <p className="empty-state-title">No hay fotógrafos</p>
                            <p className="empty-state-text">Agrega fotógrafos a tu equipo</p>
                            <button className="btn btn-primary" onClick={openNewModal}>
                                <Plus size={20} />
                                Agregar Fotógrafo
                            </button>
                        </div>
                    ) : (
                        <div className="grid-cards">
                            {filteredFotografos.map((fotografo) => (
                                <div key={fotografo.id} className="user-card">
                                    <div className="user-card-header">
                                        <div className="avatar avatar-lg">
                                            {fotografo.usuario?.nombre?.charAt(0).toUpperCase() || 'F'}
                                        </div>
                                        <div className="user-card-actions">
                                            <button
                                                className="btn btn-ghost btn-icon"
                                                onClick={() => handleEdit(fotografo)}
                                                title="Editar"
                                            >
                                                <Edit2 size={16} />
                                            </button>
                                            <button
                                                className="btn btn-ghost btn-icon"
                                                onClick={() => handleDelete(fotografo.id)}
                                                title="Eliminar"
                                            >
                                                <Trash2 size={16} />
                                            </button>
                                        </div>
                                    </div>
                                    <div className="user-card-body">
                                        <h4 className="user-card-name">{fotografo.usuario?.nombre || 'Sin nombre'}</h4>
                                        <p className="user-card-email">{fotografo.usuario?.correo}</p>
                                        {fotografo.especialidad && (
                                            <span className="badge badge-primary">{fotografo.especialidad}</span>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* Modal */}
            {showModal && (
                <div className="modal-overlay" onClick={() => setShowModal(false)}>
                    <div className="modal" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3 className="modal-title">
                                {editingFotografo ? 'Editar Fotógrafo' : 'Nuevo Fotógrafo'}
                            </h3>
                            <button className="btn btn-ghost btn-icon" onClick={() => setShowModal(false)}>
                                <X size={20} />
                            </button>
                        </div>
                        <form onSubmit={handleSubmit}>
                            <div className="modal-body">
                                <div className="form-group">
                                    <label className="form-label">
                                        <User size={16} />
                                        Usuario *
                                    </label>
                                    <select
                                        className="form-select"
                                        value={formData.usuario_id}
                                        onChange={(e) => setFormData({ ...formData, usuario_id: e.target.value })}
                                        required
                                        disabled={editingFotografo}
                                    >
                                        <option value="">Seleccionar usuario</option>
                                        {availableUsers.map((user) => (
                                            <option key={user.id} value={user.id}>
                                                {user.nombre} ({user.correo})
                                            </option>
                                        ))}
                                    </select>
                                    {availableUsers.length === 0 && !editingFotografo && (
                                        <p className="form-help">
                                            No hay usuarios con rol "fotografo" disponibles. Primero registra usuarios con ese rol.
                                        </p>
                                    )}
                                </div>

                                <div className="form-group">
                                    <label className="form-label">
                                        <Camera size={16} />
                                        Especialidad
                                    </label>
                                    <input
                                        type="text"
                                        className="form-input"
                                        value={formData.especialidad}
                                        onChange={(e) => setFormData({ ...formData, especialidad: e.target.value })}
                                        placeholder="Ej: Bodas, Retratos, Eventos..."
                                    />
                                </div>
                            </div>
                            <div className="modal-footer">
                                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                                    Cancelar
                                </button>
                                <button type="submit" className="btn btn-primary">
                                    {editingFotografo ? 'Guardar Cambios' : 'Crear Fotógrafo'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    )
}

export default Fotografos
