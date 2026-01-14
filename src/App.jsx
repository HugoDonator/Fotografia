import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './context/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'
import Layout from './components/Layout'
import Login from './pages/Login'
import Register from './pages/Register'
import Dashboard from './pages/Dashboard'
import Clientes from './pages/Clientes'
import Fotografos from './pages/Fotografos'
import Vendedores from './pages/Vendedores'
import Planes from './pages/Planes'
import Calendario from './pages/Calendario'
import Citas from './pages/Citas'
import Pagos from './pages/Pagos'
import Tareas from './pages/Tareas'
import AdminUsuarios from './pages/AdminUsuarios'

function App() {
    const { user } = useAuth()

    return (
        <Routes>
            {/* Public Routes */}
            <Route path="/login" element={user ? <Navigate to="/dashboard" /> : <Login />} />
            <Route path="/registro" element={user ? <Navigate to="/dashboard" /> : <Register />} />

            {/* Protected Routes */}
            <Route path="/" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
                <Route index element={<Navigate to="/dashboard" replace />} />
                <Route path="dashboard" element={<Dashboard />} />
                <Route path="calendario" element={<Calendario />} />
                <Route path="citas" element={<Citas />} />
                <Route path="clientes" element={<Clientes />} />
                <Route path="fotografos" element={<ProtectedRoute allowedRoles={['admin']}><Fotografos /></ProtectedRoute>} />
                <Route path="vendedores" element={<ProtectedRoute allowedRoles={['admin']}><Vendedores /></ProtectedRoute>} />
                <Route path="planes" element={<Planes />} />
                <Route path="pagos" element={<ProtectedRoute allowedRoles={['admin']}><Pagos /></ProtectedRoute>} />
                <Route path="tareas" element={<Tareas />} />
                {/* Admin Only Routes */}
                <Route path="admin/usuarios" element={<ProtectedRoute allowedRoles={['admin']}><AdminUsuarios /></ProtectedRoute>} />
            </Route>

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
    )
}

export default App
