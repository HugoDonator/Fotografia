import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { Search, UserCog, Shield, Check, X, Clock, User, Mail, Phone } from 'lucide-react'
import './Pages.css'

const AdminUsuarios = () => {
    const [usuarios, setUsuarios] = useState([])
    const [loading, setLoading] = useState(true)
    const [searchTerm, setSearchTerm] = useState('')
    const [filterRol, setFilterRol] = useState('todos')

    useEffect(() => { fetchUsuarios() }, [])

    const fetchUsuarios = async () => {
        try {
            const { data, error } = await supabase
                .from('usuarios')
                .select('*')
                .order('creado_en', { ascending: false })

            if (error) throw error
            setUsuarios(data || [])
        } catch (error) {
            console.error('Error:', error)
        } finally { setLoading(false) }
    }

    const updateRol = async (userId, newRol) => {
        try {
            const { error } = await supabase
                .from('usuarios')
                .update({ rol: newRol, actualizado_en: new Date().toISOString() })
                .eq('id', userId)

            if (error) throw error
            fetchUsuarios()
        } catch (error) {
            alert('Error al actualizar el rol')
        }
    }

    const deleteUsuario = async (userId) => {
        if (!confirm('¿Estás seguro de eliminar este usuario?')) return
        try {
            const { error } = await supabase.from('usuarios').delete().eq('id', userId)
            if (error) throw error
            fetchUsuarios()
        } catch (error) {
            alert('Error al eliminar')
        }
    }

    const getRolBadge = (rol) => {
        const config = {
            admin: { class: 'badge-danger', icon: Shield },
            fotografo: { class: 'badge-primary', icon: User },
            vendedor: { class: 'badge-success', icon: User },
            asistente: { class: 'badge-warning', icon: User },
            pendiente: { class: 'badge-gray', icon: Clock }
        }
        const { class: cls, icon: Icon } = config[rol] || config.pendiente
        return <span className={`badge ${cls}`}><Icon size={12} />{rol}</span>
    }

    const formatDate = (date) => new Date(date).toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' })

    const filteredUsuarios = usuarios.filter(u => {
        const matchesSearch = u.nombre?.toLowerCase().includes(searchTerm.toLowerCase()) || u.correo?.toLowerCase().includes(searchTerm.toLowerCase())
        const matchesFilter = filterRol === 'todos' || u.rol === filterRol
        return matchesSearch && matchesFilter
    })

    const pendingCount = usuarios.filter(u => u.rol === 'pendiente').length

    if (loading) return <div className="loading-overlay" style={{ position: 'relative', minHeight: '400px', background: 'transparent' }}><div className="spinner"></div></div>

    return (
        <div className="page">
            <div className="page-header">
                <div>
                    <h1 className="page-title">Panel de Administración</h1>
                    <p className="page-subtitle">Gestiona usuarios y asigna roles</p>
                </div>
                {pendingCount > 0 && (
                    <div className="pending-alert">
                        <Clock size={20} />
                        <span>{pendingCount} usuario(s) pendiente(s) de aprobación</span>
                    </div>
                )}
            </div>

            <div className="card">
                <div className="card-body">
                    <div className="flex gap-md mb-xl" style={{ flexWrap: 'wrap' }}>
                        <div className="search-input-wrapper" style={{ flex: 1, minWidth: '250px' }}>
                            <Search className="search-icon" size={20} />
                            <input type="text" className="form-input" placeholder="Buscar usuarios..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
                        </div>
                        <select className="form-select" value={filterRol} onChange={(e) => setFilterRol(e.target.value)} style={{ minWidth: '150px' }}>
                            <option value="todos">Todos los roles</option>
                            <option value="pendiente">⏳ Pendientes</option>
                            <option value="admin">🛡️ Admin</option>
                            <option value="fotografo">📸 Fotógrafo</option>
                            <option value="vendedor">💼 Vendedor</option>
                            <option value="asistente">👤 Asistente</option>
                        </select>
                    </div>

                    {filteredUsuarios.length === 0 ? (
                        <div className="empty-state"><div className="empty-state-icon"><UserCog size={32} /></div><p className="empty-state-title">No hay usuarios</p></div>
                    ) : (
                        <div className="table-container">
                            <table className="table">
                                <thead>
                                    <tr><th>Usuario</th><th>Correo</th><th>Rol Actual</th><th>Registrado</th><th>Asignar Rol</th><th>Acciones</th></tr>
                                </thead>
                                <tbody>
                                    {filteredUsuarios.map((u) => (
                                        <tr key={u.id} className={u.rol === 'pendiente' ? 'pending-row' : ''}>
                                            <td>
                                                <div className="flex items-center gap-md">
                                                    <div className="avatar avatar-sm">{u.nombre?.charAt(0).toUpperCase() || 'U'}</div>
                                                    <span className="font-medium">{u.nombre}</span>
                                                </div>
                                            </td>
                                            <td>{u.correo}</td>
                                            <td>{getRolBadge(u.rol)}</td>
                                            <td>{formatDate(u.creado_en)}</td>
                                            <td>
                                                <select className="form-select" value={u.rol} onChange={(e) => updateRol(u.id, e.target.value)} style={{ minWidth: '130px' }}>
                                                    <option value="pendiente">⏳ Pendiente</option>
                                                    <option value="admin">🛡️ Admin</option>
                                                    <option value="fotografo">📸 Fotógrafo</option>
                                                    <option value="vendedor">💼 Vendedor</option>
                                                    <option value="asistente">👤 Asistente</option>
                                                </select>
                                            </td>
                                            <td>
                                                <button className="btn btn-ghost btn-icon" onClick={() => deleteUsuario(u.id)} title="Eliminar"><X size={16} /></button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}

export default AdminUsuarios
