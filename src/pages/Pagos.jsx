import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { Search, DollarSign, CreditCard, Plus, X, CheckCircle, Clock, XCircle, User } from 'lucide-react'
import './Pages.css'

const Pagos = () => {
    const [pagos, setPagos] = useState([])
    const [clientes, setClientes] = useState([])
    const [loading, setLoading] = useState(true)
    const [searchTerm, setSearchTerm] = useState('')
    const [showModal, setShowModal] = useState(false)
    const [formData, setFormData] = useState({
        cliente_id: '', monto: '', metodo_pago: 'efectivo', estado: 'pendiente'
    })

    useEffect(() => { fetchData() }, [])

    const fetchData = async () => {
        try {
            const [pagosRes, clientesRes] = await Promise.all([
                supabase.from('pagos').select('*, cliente:clientes(nombre)').order('creado_en', { ascending: false }),
                supabase.from('clientes').select('id, nombre')
            ])
            setPagos(pagosRes.data || [])
            setClientes(clientesRes.data || [])
        } catch (error) {
            console.error('Error:', error)
        } finally { setLoading(false) }
    }

    const handleSubmit = async (e) => {
        e.preventDefault()
        try {
            const { error } = await supabase.from('pagos').insert([{
                ...formData, monto: parseFloat(formData.monto), cliente_id: formData.cliente_id || null
            }])
            if (error) throw error
            setShowModal(false)
            setFormData({ cliente_id: '', monto: '', metodo_pago: 'efectivo', estado: 'pendiente' })
            fetchData()
        } catch (error) { alert('Error al registrar el pago') }
    }

    const updateStatus = async (id, newStatus) => {
        try {
            const { error } = await supabase.from('pagos').update({ estado: newStatus }).eq('id', id)
            if (error) throw error
            fetchData()
        } catch (error) { alert('Error al actualizar') }
    }

    const getStatusBadge = (estado) => {
        const config = {
            completado: { class: 'badge-success', text: '✅ Completado' },
            pendiente: { class: 'badge-warning', text: '⏳ Pendiente' },
            fallido: { class: 'badge-danger', text: '❌ Fallido' }
        }
        const { class: cls, text } = config[estado] || config.pendiente
        return <span className={`badge ${cls}`}>{text}</span>
    }

    const totals = pagos.reduce((acc, p) => {
        if (p.estado === 'completado') acc.completados += Number(p.monto)
        else if (p.estado === 'pendiente') acc.pendientes += Number(p.monto)
        return acc
    }, { completados: 0, pendientes: 0 })

    const filteredPagos = pagos.filter(p => p.cliente?.nombre?.toLowerCase().includes(searchTerm.toLowerCase()))

    if (loading) return <div className="loading-overlay" style={{ position: 'relative', minHeight: '400px', background: 'transparent' }}><div className="spinner"></div></div>

    return (
        <div className="page">
            <div className="page-header">
                <div><h1 className="page-title">Pagos</h1><p className="page-subtitle">Gestiona los pagos</p></div>
                <button className="btn btn-primary" onClick={() => setShowModal(true)}><Plus size={20} />Registrar Pago</button>
            </div>

            <div className="stats-grid" style={{ marginBottom: 'var(--spacing-xl)' }}>
                <div className="stat-card"><div className="stat-card-icon success"><DollarSign size={24} /></div><div className="stat-card-value">${totals.completados.toLocaleString()}</div><div className="stat-card-label">Completados</div></div>
                <div className="stat-card"><div className="stat-card-icon warning"><Clock size={24} /></div><div className="stat-card-value">${totals.pendientes.toLocaleString()}</div><div className="stat-card-label">Pendientes</div></div>
            </div>

            <div className="card"><div className="card-body">
                <div className="search-bar"><div className="search-input-wrapper"><Search className="search-icon" size={20} /><input type="text" className="form-input" placeholder="Buscar..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} /></div></div>

                {filteredPagos.length === 0 ? (
                    <div className="empty-state"><div className="empty-state-icon"><CreditCard size={32} /></div><p className="empty-state-title">No hay pagos</p></div>
                ) : (
                    <div className="table-container"><table className="table"><thead><tr><th>Cliente</th><th>Monto</th><th>Método</th><th>Estado</th><th>Acciones</th></tr></thead><tbody>
                        {filteredPagos.map((p) => (
                            <tr key={p.id}>
                                <td><div className="flex items-center gap-md"><div className="avatar avatar-sm">{p.cliente?.nombre?.charAt(0) || 'P'}</div><span>{p.cliente?.nombre || 'Sin cliente'}</span></div></td>
                                <td><span className="font-semibold" style={{ color: 'var(--success-600)' }}>${Number(p.monto).toLocaleString()}</span></td>
                                <td>{p.metodo_pago}</td>
                                <td>{getStatusBadge(p.estado)}</td>
                                <td><select className="status-select" value={p.estado} onChange={(e) => updateStatus(p.id, e.target.value)}><option value="pendiente">Pendiente</option><option value="completado">Completado</option><option value="fallido">Fallido</option></select></td>
                            </tr>
                        ))}
                    </tbody></table></div>
                )}
            </div></div>

            {showModal && (
                <div className="modal-overlay" onClick={() => setShowModal(false)}>
                    <div className="modal" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header"><h3 className="modal-title">Registrar Pago</h3><button className="btn btn-ghost btn-icon" onClick={() => setShowModal(false)}><X size={20} /></button></div>
                        <form onSubmit={handleSubmit}><div className="modal-body">
                            <div className="form-group"><label className="form-label">Cliente</label><select className="form-select" value={formData.cliente_id} onChange={(e) => setFormData({ ...formData, cliente_id: e.target.value })}><option value="">Seleccionar</option>{clientes.map(c => <option key={c.id} value={c.id}>{c.nombre}</option>)}</select></div>
                            <div className="form-group"><label className="form-label">Monto *</label><input type="number" className="form-input" value={formData.monto} onChange={(e) => setFormData({ ...formData, monto: e.target.value })} required min="0" step="0.01" /></div>
                            <div className="form-group"><label className="form-label">Método</label><select className="form-select" value={formData.metodo_pago} onChange={(e) => setFormData({ ...formData, metodo_pago: e.target.value })}><option value="efectivo">Efectivo</option><option value="tarjeta">Tarjeta</option><option value="transferencia">Transferencia</option></select></div>
                            <div className="form-group"><label className="form-label">Estado</label><select className="form-select" value={formData.estado} onChange={(e) => setFormData({ ...formData, estado: e.target.value })}><option value="pendiente">Pendiente</option><option value="completado">Completado</option></select></div>
                        </div><div className="modal-footer"><button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancelar</button><button type="submit" className="btn btn-primary">Registrar</button></div></form>
                    </div>
                </div>
            )}
        </div>
    )
}

export default Pagos
