import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import {
    LayoutDashboard, Calendar, Users, Camera, UserCheck, Package,
    CreditCard, ClipboardList, LogOut, X, Aperture, Shield
} from 'lucide-react'

const Sidebar = ({ collapsed, mobileOpen, onMobileClose }) => {
    const { userData, logout, isAdmin } = useAuth()
    const navigate = useNavigate()

    const handleLogout = async () => {
        await logout()
        navigate('/login')
    }

    const menuItems = [
        { path: '/dashboard', icon: LayoutDashboard, label: 'Dashboard', roles: ['admin', 'fotografo', 'vendedor', 'asistente'] },
        { path: '/calendario', icon: Calendar, label: 'Calendario', roles: ['admin', 'fotografo', 'vendedor', 'asistente'] },
        { path: '/citas', icon: ClipboardList, label: 'Citas', roles: ['admin', 'fotografo', 'vendedor', 'asistente'] },
        { path: '/clientes', icon: Users, label: 'Clientes', roles: ['admin', 'vendedor', 'asistente'] },
        { path: '/fotografos', icon: Camera, label: 'Fotógrafos', roles: ['admin'] },
        { path: '/vendedores', icon: UserCheck, label: 'Vendedores', roles: ['admin'] },
        { path: '/planes', icon: Package, label: 'Planes', roles: ['admin', 'vendedor'] },
        { path: '/pagos', icon: CreditCard, label: 'Pagos', roles: ['admin'] },
        { path: '/tareas', icon: ClipboardList, label: 'Tareas', roles: ['admin', 'fotografo', 'vendedor', 'asistente'] }
    ]

    const adminItems = [
        { path: '/admin/usuarios', icon: Shield, label: 'Gestión Usuarios', roles: ['admin'] }
    ]

    const filteredMenuItems = menuItems.filter(item => item.roles.includes(userData?.rol || ''))
    const filteredAdminItems = adminItems.filter(item => item.roles.includes(userData?.rol || ''))

    return (
        <aside className={`sidebar ${collapsed ? 'collapsed' : ''} ${mobileOpen ? 'mobile-open' : ''}`}>
            <div className="sidebar-header">
                <div className="sidebar-logo">
                    <Aperture size={28} />
                    {!collapsed && <span>FotoStudio</span>}
                </div>
                <button className="mobile-close" onClick={onMobileClose}><X size={24} /></button>
            </div>

            <nav className="sidebar-nav">
                <ul className="sidebar-menu">
                    {filteredMenuItems.map((item) => (
                        <li key={item.path}>
                            <NavLink to={item.path} className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`} onClick={onMobileClose}>
                                <item.icon size={20} />
                                {!collapsed && <span>{item.label}</span>}
                            </NavLink>
                        </li>
                    ))}
                </ul>

                {filteredAdminItems.length > 0 && (
                    <>
                        {!collapsed && <div className="sidebar-section-title">Administración</div>}
                        <ul className="sidebar-menu">
                            {filteredAdminItems.map((item) => (
                                <li key={item.path}>
                                    <NavLink to={item.path} className={({ isActive }) => `sidebar-link admin-link ${isActive ? 'active' : ''}`} onClick={onMobileClose}>
                                        <item.icon size={20} />
                                        {!collapsed && <span>{item.label}</span>}
                                    </NavLink>
                                </li>
                            ))}
                        </ul>
                    </>
                )}
            </nav>

            <div className="sidebar-footer">
                <div className="sidebar-user">
                    <div className="avatar">{userData?.nombre?.charAt(0).toUpperCase() || 'U'}</div>
                    {!collapsed && (
                        <div className="sidebar-user-info">
                            <span className="sidebar-user-name">{userData?.nombre}</span>
                            <span className="sidebar-user-role">{userData?.rol}</span>
                        </div>
                    )}
                </div>
                <button className="sidebar-logout" onClick={handleLogout} title="Cerrar sesión">
                    <LogOut size={20} />
                    {!collapsed && <span>Salir</span>}
                </button>
            </div>
        </aside>
    )
}

export default Sidebar
