import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const ProtectedRoute = ({ children, allowedRoles = [] }) => {
    const { user, userData, loading } = useAuth()
    const location = useLocation()

    if (loading) {
        return (
            <div className="loading-overlay">
                <div className="spinner"></div>
            </div>
        )
    }

    if (!user) {
        return <Navigate to="/login" state={{ from: location }} replace />
    }

    // If allowedRoles is specified, check if user has permission
    if (allowedRoles.length > 0 && userData && !allowedRoles.includes(userData.rol)) {
        return <Navigate to="/dashboard" replace />
    }

    return children
}

export default ProtectedRoute
