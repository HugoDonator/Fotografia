import { useState, useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { Calendar, Users, Camera, DollarSign, Clock, ArrowRight, CheckCircle, XCircle } from 'lucide-react'
import './Dashboard.css'

const Dashboard = () => {
    const { userData, isAdmin } = useAuth()
    const [stats, setStats] = useState({ totalCitas: 0, citasHoy: 0, totalClientes: 0, ingresosMes: 0 })
    const [recentCitas, setRecentCitas] = useState([])
    const [loading, setLoading] = useState(true)
    const mountedRef = useRef(true)

    useEffect(() => {
        mountedRef.current = true

        const fetchData = async () => {
            // Timeout after 3 seconds
            const timeout = setTimeout(() => {
                if (mountedRef.current && loading) {
                    setLoading(false)
                }
            }, 3000)

            try {
                const today = new Date().toISOString().split('T')[0]
                const startOfMonth = new Date()
                startOfMonth.setDate(1)
                startOfMonth.setHours(0, 0, 0, 0)

                // Run all queries in parallel for speed
                const [citasTotal, citasHoy, clientesTotal, pagosData, citasRecientes] = await Promise.allSettled([
                    supabase.from('citas').select('*', { count: 'exact', head: true }),
                    supabase.from('citas').select('*', { count: 'exact', head: true }).gte('fecha_hora', `${today}T00:00:00`).lt('fecha_hora', `${today}T23:59:59`),
                    supabase.from('clientes').select('*', { count: 'exact', head: true }),
                    supabase.from('pagos').select('monto').eq('estado', 'completado').gte('fecha_pago', startOfMonth.toISOString()),
                    supabase.from('citas').select('*, cliente:clientes(nombre), plan:planes(nombre)').order('fecha_hora', { ascending: false }).limit(5)
                ])

                if (!mountedRef.current) return

                const ingresosMes = pagosData.status === 'fulfilled' && pagosData.value.data
                    ? pagosData.value.data.reduce((sum, p) => sum + Number(p.monto || 0), 0)
                    : 0

                setStats({
                    totalCitas: citasTotal.status === 'fulfilled' ? (citasTotal.value.count || 0) : 0,
                    citasHoy: citasHoy.status === 'fulfilled' ? (citasHoy.value.count || 0) : 0,
                    totalClientes: clientesTotal.status === 'fulfilled' ? (clientesTotal.value.count || 0) : 0,
                    ingresosMes
                })

                if (citasRecientes.status === 'fulfilled') {
                    setRecentCitas(citasRecientes.value.data || [])
                }
            } catch (error) {
                console.error('Dashboard error:', error)
            } finally {
                clearTimeout(timeout)
                if (mountedRef.current) setLoading(false)
            }
        }

        fetchData()
        return () => { mountedRef.current = false }
    }, [])

    const getStatusBadge = (estado) => {
        const config = {
            programada: { class: 'badge-primary', icon: Clock, text: 'Programada' },
            completada: { class: 'badge-success', icon: CheckCircle, text: 'Completada' },
            cancelada: { class: 'badge-danger', icon: XCircle, text: 'Cancelada' }
        }
        const c = config[estado] || config.programada
        return <span className={`badge ${c.class}`}><c.icon size={12} />{c.text}</span>
    }

    const formatDate = (dateString) => {
        try {
            return new Intl.DateTimeFormat('es-ES', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(dateString))
        } catch { return '' }
    }

    if (loading) {
        return <div className="loading-overlay" style={{ position: 'relative', minHeight: '300px', background: 'transparent' }}><div className="spinner"></div></div>
    }

    return (
        <div className="dashboard">
            <div className="page-header">
                <div>
                    <h1 className="page-title">Dashboard</h1>
                    <p className="page-subtitle">Bienvenido, {userData?.nombre || 'Usuario'}. Aquí está el resumen de tu estudio.</p>
                </div>
            </div>

            <div className="stats-grid">
                <div className="stat-card">
                    <div className="stat-card-icon primary"><Calendar size={24} /></div>
                    <div className="stat-card-value">{stats.totalCitas}</div>
                    <div className="stat-card-label">Total de Citas</div>
                </div>

                <div className="stat-card">
                    <div className="stat-card-icon success"><Clock size={24} /></div>
                    <div className="stat-card-value">{stats.citasHoy}</div>
                    <div className="stat-card-label">Citas Hoy</div>
                </div>

                <div className="stat-card">
                    <div className="stat-card-icon warning"><Users size={24} /></div>
                    <div className="stat-card-value">{stats.totalClientes}</div>
                    <div className="stat-card-label">Clientes</div>
                </div>

                {isAdmin && (
                    <div className="stat-card">
                        <div className="stat-card-icon danger"><DollarSign size={24} /></div>
                        <div className="stat-card-value">${stats.ingresosMes.toLocaleString()}</div>
                        <div className="stat-card-label">Ingresos del Mes</div>
                    </div>
                )}
            </div>

            <div className="content-grid">
                <div className="card">
                    <div className="card-header">
                        <h3>Citas Recientes</h3>
                        <Link to="/citas" className="btn btn-ghost btn-sm">Ver todas <ArrowRight size={16} /></Link>
                    </div>
                    <div className="card-body">
                        {recentCitas.length === 0 ? (
                            <div className="empty-state">
                                <div className="empty-state-icon"><Calendar size={32} /></div>
                                <p className="empty-state-title">Sin citas recientes</p>
                                <Link to="/calendario" className="btn btn-primary">Crear Cita</Link>
                            </div>
                        ) : (
                            <div className="recent-list">
                                {recentCitas.map((cita) => (
                                    <div key={cita.id} className="recent-item">
                                        <div className="recent-item-avatar"><Camera size={20} /></div>
                                        <div className="recent-item-info">
                                            <div className="recent-item-title">{cita.cliente?.nombre || 'Cliente'}</div>
                                            <div className="recent-item-subtitle">{cita.plan?.nombre || 'Sin plan'} • {formatDate(cita.fecha_hora)}</div>
                                        </div>
                                        {getStatusBadge(cita.estado)}
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                <div className="card">
                    <div className="card-header"><h3>Acciones Rápidas</h3></div>
                    <div className="card-body">
                        <div className="quick-actions">
                            <Link to="/calendario" className="quick-action-btn"><Calendar size={24} /><span>Nueva Cita</span></Link>
                            <Link to="/clientes" className="quick-action-btn"><Users size={24} /><span>Nuevo Cliente</span></Link>
                            <Link to="/planes" className="quick-action-btn"><Camera size={24} /><span>Ver Planes</span></Link>
                            <Link to="/pagos" className="quick-action-btn"><DollarSign size={24} /><span>Registrar Pago</span></Link>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}

export default Dashboard
