import { createContext, useContext, useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'

const AuthContext = createContext({})

export const useAuth = () => useContext(AuthContext)

const CACHE_KEY = 'fotostudio_user'

const getCache = () => {
    try {
        const data = localStorage.getItem(CACHE_KEY)
        return data ? JSON.parse(data) : null
    } catch { return null }
}

const setCache = (data) => {
    try { localStorage.setItem(CACHE_KEY, JSON.stringify(data)) } catch { }
}

const clearCache = () => {
    try { localStorage.removeItem(CACHE_KEY) } catch { }
}

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null)
    const [userData, setUserData] = useState(null)
    const [loading, setLoading] = useState(true)

    const fetchUserData = (email) => {
        return new Promise(async (resolve) => {
            // Timeout after 4 seconds
            const timeout = setTimeout(() => {
                console.log('⏱️ Query timeout, using cache')
                resolve(getCache())
            }, 4000)

            try {
                const { data, error } = await supabase
                    .from('usuarios')
                    .select('id, correo, nombre, rol')
                    .eq('correo', email)
                    .single()

                clearTimeout(timeout)

                if (error) {
                    console.log('❌ DB error:', error.message)
                    resolve(getCache())
                    return
                }

                if (data) {
                    console.log('✅ Got user:', data.nombre, data.rol)
                    setCache(data)
                    resolve(data)
                } else {
                    resolve(null)
                }
            } catch (e) {
                clearTimeout(timeout)
                console.log('❌ Exception:', e.message)
                resolve(getCache())
            }
        })
    }

    useEffect(() => {
        let mounted = true

        const init = async () => {
            // Max 5 sec total
            const globalTimeout = setTimeout(() => {
                if (mounted && loading) {
                    console.log('⏱️ Global timeout')
                    const cached = getCache()
                    if (cached) {
                        setUserData(cached)
                        setUser({ email: cached.correo })
                    }
                    setLoading(false)
                }
            }, 5000)

            try {
                const { data: { session } } = await supabase.auth.getSession()

                if (!mounted) return

                if (session?.user) {
                    setUser(session.user)
                    const data = await fetchUserData(session.user.email)
                    if (mounted) {
                        setUserData(data)
                        setLoading(false)
                    }
                } else {
                    clearCache()
                    setLoading(false)
                }

                clearTimeout(globalTimeout)
            } catch (e) {
                console.log('❌ Init error:', e)
                clearTimeout(globalTimeout)
                if (mounted) setLoading(false)
            }
        }

        init()

        const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
            if (!mounted) return

            if (event === 'SIGNED_IN' && session?.user) {
                setUser(session.user)
                const data = await fetchUserData(session.user.email)
                if (mounted) {
                    setUserData(data)
                    setLoading(false)
                }
            } else if (event === 'SIGNED_OUT') {
                clearCache()
                setUser(null)
                setUserData(null)
            }
        })

        return () => {
            mounted = false
            subscription.unsubscribe()
        }
    }, [])

    const login = async (email, password) => {
        try {
            const { error } = await supabase.auth.signInWithPassword({ email, password })
            if (error) throw error

            const data = await fetchUserData(email)
            if (!data) {
                await supabase.auth.signOut()
                return { success: false, error: 'Usuario no encontrado en la base de datos.' }
            }
            if (data.rol === 'pendiente') {
                await supabase.auth.signOut()
                return { success: false, error: 'Cuenta pendiente de aprobación.' }
            }
            setUserData(data)
            return { success: true }
        } catch (e) {
            return { success: false, error: e.message }
        }
    }

    const register = async (email, password, nombre, rol = 'pendiente') => {
        try {
            const { error } = await supabase.auth.signUp({ email, password })
            if (error) throw error
            await supabase.from('usuarios').insert([{ correo: email, nombre, contraseña_hash: 'managed', rol }])
            return { success: true }
        } catch (e) {
            return { success: false, error: e.message }
        }
    }

    const logout = async () => {
        clearCache()
        await supabase.auth.signOut()
        setUser(null)
        setUserData(null)
    }

    const rol = userData?.rol || null

    if (loading) {
        return <div className="loading-overlay"><div className="spinner"></div></div>
    }

    return (
        <AuthContext.Provider value={{
            user, userData, loading, login, register, logout, rol,
            isAdmin: rol === 'admin',
            isFotografo: rol === 'fotografo',
            isVendedor: rol === 'vendedor',
            isAsistente: rol === 'asistente',
            isPendiente: rol === 'pendiente'
        }}>
            {children}
        </AuthContext.Provider>
    )
}
