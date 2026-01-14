import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import {
    Plus,
    Search,
    Edit2,
    Trash2,
    X,
    User,
    Mail,
    Phone,
    FileText
} from 'lucide-react'
import './Pages.css'

const Clientes = () => {
    const [clientes, setClientes] = useState([])
    const [loading, setLoading] = useState(true)
    const [searchTerm, setSearchTerm] = useState('')
    const [showModal, setShowModal] = useState(false)
    const [editingCliente, setEditingCliente] = useState(null)
    const [formData, setFormData] = useState({
        nombre: '',
        correo: '',
        telefono: '',
        notas: ''
    })

    useEffect(() => {
        fetchClientes()
    }, [])

    const fetchClientes = async () => {
        try {
            const { data, error } = await supabase
                .from('clientes')
                .select('*')
                .order('creado_en', { ascending: false })

            if (error) throw error
            setClientes(data || [])
        } catch (error) {
            console.error('Error fetching clientes:', error)
        } finally {
            setLoading(false)
        }
    }

    const handleSubmit = async (e) => {
        e.preventDefault()
        try {
            if (editingCliente) {
                const { error } = await supabase
                    .from('clientes')
                    .update({
                        ...formData,
                        actualizado_en: new Date().toISOString()
                    })
                    .eq('id', editingCliente.id)

                if (error) throw error
            } else {
                const { error } = await supabase
                    .from('clientes')
                    .insert([formData])

                if (error) throw error
            }

            setShowModal(false)
            setEditingCliente(null)
            setFormData({ nombre: '', correo: '', telefono: '', notas: '' })
            fetchClientes()
        } catch (error) {
            console.error('Error saving cliente:', error)
            alert('Error al guardar el cliente')
        }
    }

    const handleEdit = (cliente) => {
        setEditingCliente(cliente)
        setFormData({
            nombre: cliente.nombre,
            correo: cliente.correo || '',
            telefono: cliente.telefono || '',
            notas: cliente.notas || ''
        })
        setShowModal(true)
    }

    const handleDelete = async (id) => {
        if (!confirm('¿Estás seguro de eliminar este cliente?')) return

        try {
            const { error } = await supabase
                .from('clientes')
                .delete()
                .eq('id', id)

            if (error) throw error
            fetchClientes()
        } catch (error) {
            console.error('Error deleting cliente:', error)
            alert('Error al eliminar el cliente')
        }
    }

    const openNewModal = () => {
        setEditingCliente(null)
        setFormData({ nombre: '', correo: '', telefono: '', notas: '' })
        setShowModal(true)
    }

    const filteredClientes = clientes.filter(cliente =>
        cliente.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
        cliente.correo?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        cliente.telefono?.includes(searchTerm)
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
                    <h1 className="page-title">Clientes</h1>
                    <p className="page-subtitle">Gestiona tu base de clientes</p>
                </div>
                <div className="page-actions">
                    <button className="btn btn-primary" onClick={openNewModal}>
                        <Plus size={20} />
                        Nuevo Cliente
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
                                placeholder="Buscar clientes..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                    </div>

                    {filteredClientes.length === 0 ? (
                        <div className="empty-state">
                            <div className="empty-state-icon">
                                <User size={32} />
                            </div>
                            <p className="empty-state-title">No hay clientes</p>
                            <p className="empty-state-text">Agrega tu primer cliente para comenzar</p>
                            <button className="btn btn-primary" onClick={openNewModal}>
                                <Plus size={20} />
                                Agregar Cliente
                            </button>
                        </div>
                    ) : (
                        <div className="table-container">
                            <table className="table">
                                <thead>
                                    <tr>
                                        <th>Nombre</th>
                                        <th>Correo</th>
                                        <th>Teléfono</th>
                                        <th>Notas</th>
                                        <th>Acciones</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredClientes.map((cliente) => (
                                        <tr key={cliente.id}>
                                            <td>
                                                <div className="flex items-center gap-md">
                                                    <div className="avatar avatar-sm">
                                                        {cliente.nombre.charAt(0).toUpperCase()}
                                                    </div>
                                                    <span className="font-medium">{cliente.nombre}</span>
                                                </div>
                                            </td>
                                            <td>{cliente.correo || '-'}</td>
                                            <td>{cliente.telefono || '-'}</td>
                                            <td className="truncate" style={{ maxWidth: '200px' }}>
                                                {cliente.notas || '-'}
                                            </td>
                                            <td>
                                                <div className="table-actions">
                                                    <button
                                                        className="btn btn-ghost btn-icon"
                                                        onClick={() => handleEdit(cliente)}
                                                        title="Editar"
                                                    >
                                                        <Edit2 size={16} />
                                                    </button>
                                                    <button
                                                        className="btn btn-ghost btn-icon"
                                                        onClick={() => handleDelete(cliente.id)}
                                                        title="Eliminar"
                                                    >
                                                        <Trash2 size={16} />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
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
                                {editingCliente ? 'Editar Cliente' : 'Nuevo Cliente'}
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
                                        Nombre *
                                    </label>
                                    <input
                                        type="text"
                                        className="form-input"
                                        value={formData.nombre}
                                        onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
                                        required
                                        placeholder="Nombre completo"
                                    />
                                </div>

                                <div className="form-group">
                                    <label className="form-label">
                                        <Mail size={16} />
                                        Correo
                                    </label>
                                    <input
                                        type="email"
                                        className="form-input"
                                        value={formData.correo}
                                        onChange={(e) => setFormData({ ...formData, correo: e.target.value })}
                                        placeholder="correo@ejemplo.com"
                                    />
                                </div>

                                <div className="form-group">
                                    <label className="form-label">
                                        <Phone size={16} />
                                        Teléfono
                                    </label>
                                    <input
                                        type="tel"
                                        className="form-input"
                                        value={formData.telefono}
                                        onChange={(e) => setFormData({ ...formData, telefono: e.target.value })}
                                        placeholder="+1 234 567 8900"
                                    />
                                </div>

                                <div className="form-group">
                                    <label className="form-label">
                                        <FileText size={16} />
                                        Notas
                                    </label>
                                    <textarea
                                        className="form-textarea"
                                        value={formData.notas}
                                        onChange={(e) => setFormData({ ...formData, notas: e.target.value })}
                                        placeholder="Notas adicionales sobre el cliente..."
                                    />
                                </div>
                            </div>
                            <div className="modal-footer">
                                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                                    Cancelar
                                </button>
                                <button type="submit" className="btn btn-primary">
                                    {editingCliente ? 'Guardar Cambios' : 'Crear Cliente'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    )
}

export default Clientes
