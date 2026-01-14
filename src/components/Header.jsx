import { useAuth } from '../context/AuthContext'
import { Menu, Bell, Search } from 'lucide-react'

const Header = ({ onToggleSidebar, onToggleMobileMenu }) => {
    const { userData } = useAuth()

    return (
        <header className="header">
            <div className="header-left">
                <button className="btn btn-ghost btn-icon mobile-menu-btn" onClick={onToggleMobileMenu}>
                    <Menu size={24} />
                </button>
                <button className="btn btn-ghost btn-icon desktop-menu-btn" onClick={onToggleSidebar}>
                    <Menu size={24} />
                </button>
                <div className="header-search">
                    <Search size={20} className="search-icon" />
                    <input
                        type="text"
                        placeholder="Buscar..."
                        className="header-search-input"
                    />
                </div>
            </div>

            <div className="header-right">
                <button className="btn btn-ghost btn-icon notification-btn">
                    <Bell size={20} />
                    <span className="notification-badge">3</span>
                </button>
                <div className="header-user">
                    <div className="avatar">
                        {userData?.nombre?.charAt(0).toUpperCase() || 'U'}
                    </div>
                    <div className="header-user-info">
                        <span className="header-user-name">{userData?.nombre}</span>
                        <span className="header-user-role">{userData?.rol}</span>
                    </div>
                </div>
            </div>
        </header>
    )
}

export default Header
