import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import {
    Plus,
    Search,
    Edit2,
    Trash2,
    X,
    UserCheck,
    User
} from 'lucide-react'
import './Pages.css'

const Vendedores = () => {
    const [vendedores, setVendedores] = useState([])
    const [usuarios, setUsuarios] = useState([])
    const [loading, setLoading] = useState(true)
    const [searchTerm, setSearchTerm] = useState('')
    const [showModal, setShowModal] = useState(false)
    const [editingVendedor, setEditingVendedor] = useState(null)
    const [formData, setFormData] = useState({
        usuario_id: ''
    })

    useEffect(() => {
        fetchData()
    }, [])

    const fetchData = async () => {
        try {
            const { data: vendedoresData, error: vError } = await supabase
                .from('vendedores')
                .select(`
          *,
          usuario:usuarios(id, nombre, correo)
        `)
                .order('creado_en', { ascending: false })

            if (vError) throw vError

            const { data: usuariosData, error: uError } = await supabase
                .from('usuarios')
                .select('id, nombre, correo')
                .eq('rol', 'vendedor')

            if (uError) throw uError

            setVendedores(vendedoresData || [])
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
            if (editingVendedor) {
                const { error } = await supabase
                    .from('vendedores')
                    .update({
                        actualizado_en: new Date().toISOString()
                    })
                    .eq('id', editingVendedor.id)

                if (error) throw error
            } else {
                const { error } = await supabase
                    .from('vendedores')
                    .insert([formData])

                if (error) throw error
            }

            setShowModal(false)
            setEditingVendedor(null)
            setFormData({ usuario_id: '' })
            fetchData()
        } catch (error) {
            console.error('Error saving vendedor:', error)
            alert('Error al guardar el vendedor')
        }
    }

    const handleDelete = async (id) => {
        if (!confirm('¿Estás seguro de eliminar este vendedor?')) return

        try {
            const { error } = await supabase
                .from('vendedores')
                .delete()
                .eq('id', id)

            if (error) throw error
            fetchData()
        } catch (error) {
            console.error('Error deleting vendedor:', error)
            alert('Error al eliminar el vendedor')
        }
    }

    const openNewModal = () => {
        setEditingVendedor(null)
        setFormData({ usuario_id: '' })
        setShowModal(true)
    }

    const filteredVendedores = vendedores.filter(v =>
        v.usuario?.nombre?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        v.usuario?.correo?.toLowerCase().includes(searchTerm.toLowerCase())
    )

    const assignedUserIds = vendedores.map(v => v.usuario_id)
    const availableUsers = usuarios.filter(u =>
        !assignedUserIds.includes(u.id) || u.id === editingVendedor?.usuario_id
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
                    <h1 className="page-title">Vendedores</h1>
                    <p className="page-subtitle">Gestiona el equipo de ventas</p>
                </div>
                <div className="page-actions">
                    <button className="btn btn-primary" onClick={openNewModal}>
                        <Plus size={20} />
                        Nuevo Vendedor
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
                                placeholder="Buscar vendedores..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                    </div>

                    {filteredVendedores.length === 0 ? (
                        <div className="empty-state">
                            <div className="empty-state-icon">
                                <UserCheck size={32} />
                            </div>
                            <p className="empty-state-title">No hay vendedores</p>
                            <p className="empty-state-text">Agrega vendedores a tu equipo</p>
                            <button className="btn btn-primary" onClick={openNewModal}>
                                <Plus size={20} />
                                Agregar Vendedor
                            </button>
                        </div>
                    ) : (
                        <div className="grid-cards">
                            {filteredVendedores.map((vendedor) => (
                                <div key={vendedor.id} className="user-card">
                                    <div className="user-card-header">
                                        <div className="avatar avatar-lg">
                                            {vendedor.usuario?.nombre?.charAt(0).toUpperCase() || 'V'}
                                        </div>
                                        <div className="user-card-actions">
                                            <button
                                                className="btn btn-ghost btn-icon"
                                                onClick={() => handleDelete(vendedor.id)}
                                                title="Eliminar"
                                            >
                                                <Trash2 size={16} />
                                            </button>
                                        </div>
                                    </div>
                                    <div className="user-card-body">
                                        <h4 className="user-card-name">{vendedor.usuario?.nombre || 'Sin nombre'}</h4>
                                        <p className="user-card-email">{vendedor.usuario?.correo}</p>
                                        <span className="badge badge-success">Activo</span>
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
                            <h3 className="modal-title">Nuevo Vendedor</h3>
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
                                    >
                                        <option value="">Seleccionar usuario</option>
                                        {availableUsers.map((user) => (
                                            <option key={user.id} value={user.id}>
                                                {user.nombre} ({user.correo})
                                            </option>
                                        ))}
                                    </select>
                                    {availableUsers.length === 0 && (
                                        <p className="form-help">
                                            No hay usuarios con rol "vendedor" disponibles. Primero registra usuarios con ese rol.
                                        </p>
                                    )}
                                </div>
                            </div>
                            <div className="modal-footer">
                                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                                    Cancelar
                                </button>
                                <button type="submit" className="btn btn-primary">
                                    Crear Vendedor
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    )
}

export default Vendedores
