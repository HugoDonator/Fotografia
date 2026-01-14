import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Camera, Mail, Lock, Eye, EyeOff, User, CheckCircle, Phone } from 'lucide-react'
import './Auth.css'

const Register = () => {
    const [formData, setFormData] = useState({
        nombre: '',
        email: '',
        telefono: '',
        password: '',
        confirmPassword: ''
    })
    const [showPassword, setShowPassword] = useState(false)
    const [error, setError] = useState('')
    const [loading, setLoading] = useState(false)
    const [success, setSuccess] = useState(false)
    const { register } = useAuth()

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value })
    }

    const handleSubmit = async (e) => {
        e.preventDefault()
        setError('')

        // Validar campos requeridos
        if (!formData.nombre.trim() || !formData.email.trim() || !formData.telefono.trim()) {
            setError('Todos los campos son obligatorios')
            return
        }

        if (formData.password !== formData.confirmPassword) {
            setError('Las contraseñas no coinciden')
            return
        }

        if (formData.password.length < 6) {
            setError('La contraseña debe tener al menos 6 caracteres')
            return
        }

        setLoading(true)

        // Registrar con rol 'pendiente' - el admin asignará el rol real
        const result = await register(
            formData.email,
            formData.password,
            formData.nombre,
            'pendiente',
            formData.telefono
        )

        if (result.success) {
            setSuccess(true)
        } else {
            setError(result.error || 'Error al registrar')
        }

        setLoading(false)
    }

    // Mostrar mensaje de éxito
    if (success) {
        return (
            <div className="auth-page">
                <div className="auth-background">
                    <div className="auth-gradient-orb orb-1"></div>
                    <div className="auth-gradient-orb orb-2"></div>
                    <div className="auth-gradient-orb orb-3"></div>
                </div>

                <div className="auth-container">
                    <div className="auth-card">
                        <div className="auth-header">
                            <div className="auth-logo">
                                <Camera size={32} />
                            </div>
                            <h1>FotoStudio</h1>
                            <p>Sistema de Gestión Fotográfica</p>
                        </div>

                        <div className="auth-form">
                            <div className="success-message">
                                <div className="success-icon">
                                    <CheckCircle size={48} />
                                </div>
                                <h2>¡Registro Exitoso!</h2>
                                <p>
                                    Hemos enviado un correo de verificación a <strong>{formData.email}</strong>
                                </p>
                                <div className="success-steps">
                                    <div className="success-step">
                                        <span className="step-number">1</span>
                                        <span>Revisa tu bandeja de entrada (y spam)</span>
                                    </div>
                                    <div className="success-step">
                                        <span className="step-number">2</span>
                                        <span>Haz clic en el enlace de verificación</span>
                                    </div>
                                    <div className="success-step">
                                        <span className="step-number">3</span>
                                        <span>Espera a que el administrador te asigne un rol</span>
                                    </div>
                                </div>
                                <p className="success-note">
                                    Una vez verificado tu correo y asignado tu rol, podrás iniciar sesión.
                                </p>
                                <Link to="/login" className="btn btn-primary btn-lg w-full">
                                    Ir a Iniciar Sesión
                                </Link>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        )
    }

    return (
        <div className="auth-page">
            <div className="auth-background">
                <div className="auth-gradient-orb orb-1"></div>
                <div className="auth-gradient-orb orb-2"></div>
                <div className="auth-gradient-orb orb-3"></div>
            </div>

            <div className="auth-container">
                <div className="auth-card">
                    <div className="auth-header">
                        <div className="auth-logo">
                            <Camera size={32} />
                        </div>
                        <h1>FotoStudio</h1>
                        <p>Sistema de Gestión Fotográfica</p>
                    </div>

                    <form onSubmit={handleSubmit} className="auth-form">
                        <h2>Crear Cuenta</h2>

                        {error && (
                            <div className="auth-error">
                                {error}
                            </div>
                        )}

                        <div className="form-group">
                            <label className="form-label" htmlFor="nombre">Nombre completo *</label>
                            <div className="input-with-icon">
                                <User className="input-icon" size={20} />
                                <input
                                    id="nombre"
                                    name="nombre"
                                    type="text"
                                    className="form-input"
                                    placeholder="Juan Pérez"
                                    value={formData.nombre}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                        </div>

                        <div className="form-group">
                            <label className="form-label" htmlFor="email">Correo electrónico *</label>
                            <div className="input-with-icon">
                                <Mail className="input-icon" size={20} />
                                <input
                                    id="email"
                                    name="email"
                                    type="email"
                                    className="form-input"
                                    placeholder="tu@correo.com"
                                    value={formData.email}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                        </div>

                        <div className="form-group">
                            <label className="form-label" htmlFor="telefono">Teléfono *</label>
                            <div className="input-with-icon">
                                <Phone className="input-icon" size={20} />
                                <input
                                    id="telefono"
                                    name="telefono"
                                    type="tel"
                                    className="form-input"
                                    placeholder="+1 234 567 8900"
                                    value={formData.telefono}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                        </div>

                        <div className="form-group">
                            <label className="form-label" htmlFor="password">Contraseña *</label>
                            <div className="input-with-icon">
                                <Lock className="input-icon" size={20} />
                                <input
                                    id="password"
                                    name="password"
                                    type={showPassword ? 'text' : 'password'}
                                    className="form-input"
                                    placeholder="••••••••"
                                    value={formData.password}
                                    onChange={handleChange}
                                    required
                                    minLength={6}
                                />
                                <button
                                    type="button"
                                    className="password-toggle"
                                    onClick={() => setShowPassword(!showPassword)}
                                >
                                    {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                                </button>
                            </div>
                        </div>

                        <div className="form-group">
                            <label className="form-label" htmlFor="confirmPassword">Confirmar contraseña *</label>
                            <div className="input-with-icon">
                                <Lock className="input-icon" size={20} />
                                <input
                                    id="confirmPassword"
                                    name="confirmPassword"
                                    type={showPassword ? 'text' : 'password'}
                                    className="form-input"
                                    placeholder="••••••••"
                                    value={formData.confirmPassword}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                        </div>

                        <p className="form-note">
                            * Todos los campos son obligatorios. El administrador te asignará un rol después de verificar tu cuenta.
                        </p>

                        <button
                            type="submit"
                            className="btn btn-primary btn-lg w-full"
                            disabled={loading}
                        >
                            {loading ? (
                                <>
                                    <div className="btn-spinner"></div>
                                    Registrando...
                                </>
                            ) : 'Crear Cuenta'}
                        </button>

                        <p className="auth-link">
                            ¿Ya tienes cuenta? <Link to="/login">Inicia sesión aquí</Link>
                        </p>
                    </form>
                </div>
            </div>
        </div>
    )
}

export default Register
