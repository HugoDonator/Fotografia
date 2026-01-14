import { useState, useEffect, useRef } from 'react'
import { supabase } from '../lib/supabase'
import { Plus, Search, Edit2, Trash2, X, Package, Clock, DollarSign, Image, Upload, ChevronDown, ChevronRight, Folder } from 'lucide-react'
import Swal from 'sweetalert2'
import './Pages.css'

const Planes = () => {
    const [planes, setPlanes] = useState([])
    const [loading, setLoading] = useState(true)
    const [searchTerm, setSearchTerm] = useState('')
    const [showModal, setShowModal] = useState(false)
    const [showPhotoModal, setShowPhotoModal] = useState(false)
    const [editingPlan, setEditingPlan] = useState(null)
    const [selectedPlan, setSelectedPlan] = useState(null)
    const [selectedParentPlan, setSelectedParentPlan] = useState(null)
    const [photos, setPhotos] = useState([])
    const [uploading, setUploading] = useState(false)
    const [expandedPlans, setExpandedPlans] = useState({})
    const fileInputRef = useRef(null)
    const [formData, setFormData] = useState({
        nombre: '', descripcion: '', precio: '', duracion_minutos: '', plan_padre_id: ''
    })

    useEffect(() => { fetchPlanes() }, [])

    const fetchPlanes = async () => {
        try {
            const { data, error } = await supabase.from('planes').select('*').order('creado_en', { ascending: false })
            if (error) throw error
            setPlanes(data || [])
        } catch (error) { console.error('Error:', error) }
        finally { setLoading(false) }
    }

    const fetchPhotos = async (planId) => {
        try {
            const { data, error } = await supabase.from('fotos').select('*').eq('plan_id', planId)
            if (error) throw error
            setPhotos(data || [])
        } catch (error) { console.error('Error:', error) }
    }

    // Get folder path for storage: "PlanPadre-Subplan" or just "Plan" for main plans
    const getFolderPath = (plan, parentPlan = null) => {
        const sanitize = (name) => name.replace(/[^a-zA-Z0-9áéíóúñÁÉÍÓÚÑ\s]/g, '').trim().replace(/\s+/g, '_')

        if (parentPlan) {
            return `${sanitize(parentPlan.nombre)}-${sanitize(plan.nombre)}`
        } else if (plan.plan_padre_id) {
            const parent = planes.find(p => p.id === plan.plan_padre_id)
            if (parent) {
                return `${sanitize(parent.nombre)}-${sanitize(plan.nombre)}`
            }
        }
        return sanitize(plan.nombre)
    }

    const handleSubmit = async (e) => {
        e.preventDefault()
        try {
            const planData = {
                nombre: formData.nombre,
                descripcion: formData.descripcion,
                precio: formData.precio ? parseFloat(formData.precio) : null,
                duracion_minutos: formData.duracion_minutos ? parseInt(formData.duracion_minutos) : null,
                plan_padre_id: formData.plan_padre_id || null
            }

            if (editingPlan) {
                await supabase.from('planes').update({ ...planData, actualizado_en: new Date().toISOString() }).eq('id', editingPlan.id)
            } else {
                await supabase.from('planes').insert([planData])
            }

            setShowModal(false)
            setEditingPlan(null)
            setFormData({ nombre: '', descripcion: '', precio: '', duracion_minutos: '', plan_padre_id: '' })
            fetchPlanes()
        } catch (error) {
            console.error('Error:', error)
            alert('Error al guardar el plan')
        }
    }

    const handleEdit = (plan) => {
        setEditingPlan(plan)
        setFormData({
            nombre: plan.nombre,
            descripcion: plan.descripcion || '',
            precio: plan.precio?.toString() || '',
            duracion_minutos: plan.duracion_minutos?.toString() || '',
            plan_padre_id: plan.plan_padre_id || ''
        })
        setShowModal(true)
    }

    const handleDelete = async (id, isSubplan = false) => {
        const message = isSubplan
            ? '¿Eliminar este subplan y sus fotos?'
            : '¿Eliminar este plan, sus subplanes y fotos?'

        const result = await Swal.fire({
            title: '¿Estás seguro?',
            text: message,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#3b82f6',
            cancelButtonColor: '#6b7280',
            confirmButtonText: 'Sí, eliminar',
            cancelButtonText: 'Cancelar'
        })

        if (!result.isConfirmed) return

        try {
            // Delete photos of this plan
            await supabase.from('fotos').delete().eq('plan_id', id)

            if (!isSubplan) {
                // For main plans, also delete subplans and their photos
                const subplans = planes.filter(p => p.plan_padre_id === id)
                for (const sub of subplans) {
                    await supabase.from('fotos').delete().eq('plan_id', sub.id)
                }
                await supabase.from('planes').delete().eq('plan_padre_id', id)
            }

            // Delete the plan itself
            const { error } = await supabase.from('planes').delete().eq('id', id)
            if (error) {
                Swal.fire('Error', error.message, 'error')
                return
            }

            Swal.fire({
                title: '¡Eliminado!',
                text: 'El plan ha sido eliminado.',
                icon: 'success',
                timer: 1500,
                showConfirmButton: false
            })
            fetchPlanes()
        } catch (error) {
            Swal.fire('Error', error.message, 'error')
        }
    }

    const openNewModal = () => {
        setEditingPlan(null)
        setFormData({ nombre: '', descripcion: '', precio: '', duracion_minutos: '', plan_padre_id: '' })
        setShowModal(true)
    }

    const openPhotoModal = async (plan, parentPlan = null) => {
        setSelectedPlan(plan)
        setSelectedParentPlan(parentPlan)
        await fetchPhotos(plan.id)
        setShowPhotoModal(true)
    }

    const handleFileUpload = async (e) => {
        const files = e.target.files
        if (!files || files.length === 0 || !selectedPlan) return

        setUploading(true)
        try {
            const folderPath = getFolderPath(selectedPlan, selectedParentPlan)

            for (const file of files) {
                const fileExt = file.name.split('.').pop()
                const fileName = `${folderPath}/${Date.now()}_${Math.random().toString(36).substr(2, 9)}.${fileExt}`

                const { error: uploadError } = await supabase.storage.from('Planes').upload(fileName, file)
                if (uploadError) throw uploadError

                const { data: urlData } = supabase.storage.from('Planes').getPublicUrl(fileName)

                await supabase.from('fotos').insert([{
                    plan_id: selectedPlan.id,
                    url: urlData.publicUrl,
                    descripcion: file.name
                }])
            }

            await fetchPhotos(selectedPlan.id)
        } catch (error) {
            console.error('Error:', error)
            alert('Error al subir las fotos')
        } finally {
            setUploading(false)
            if (fileInputRef.current) fileInputRef.current.value = ''
        }
    }

    const handleDeletePhoto = async (photo) => {
        if (!confirm('¿Eliminar esta foto?')) return
        try {
            const urlParts = photo.url.split('/Planes/')
            if (urlParts.length > 1) {
                await supabase.storage.from('Planes').remove([urlParts[1]])
            }
            await supabase.from('fotos').delete().eq('id', photo.id)
            await fetchPhotos(selectedPlan.id)
        } catch (error) { alert('Error al eliminar') }
    }

    const toggleExpand = (planId) => {
        setExpandedPlans(prev => ({ ...prev, [planId]: !prev[planId] }))
    }

    const mainPlanes = planes.filter(p => !p.plan_padre_id)
    const getSubplanes = (parentId) => planes.filter(p => p.plan_padre_id === parentId)

    const filteredPlanes = mainPlanes.filter(plan =>
        plan.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
        plan.descripcion?.toLowerCase().includes(searchTerm.toLowerCase())
    )

    if (loading) return <div className="loading-overlay" style={{ position: 'relative', minHeight: '400px', background: 'transparent' }}><div className="spinner"></div></div>

    return (
        <div className="page">
            <div className="page-header">
                <div><h1 className="page-title">Planes</h1><p className="page-subtitle">Gestiona planes y paquetes fotográficos</p></div>
                <button className="btn btn-primary" onClick={openNewModal}><Plus size={20} />Nuevo Plan</button>
            </div>

            <div className="card"><div className="card-body">
                <div className="search-bar"><div className="search-input-wrapper"><Search className="search-icon" size={20} /><input type="text" className="form-input" placeholder="Buscar..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} /></div></div>

                {filteredPlanes.length === 0 ? (
                    <div className="empty-state"><div className="empty-state-icon"><Package size={32} /></div><p className="empty-state-title">No hay planes</p><button className="btn btn-primary" onClick={openNewModal}><Plus size={20} />Crear Plan</button></div>
                ) : (
                    <div className="grid-cards">
                        {filteredPlanes.map((plan) => {
                            const subplanes = getSubplanes(plan.id)
                            const isExpanded = expandedPlans[plan.id]
                            return (
                                <div key={plan.id} className="plan-card">
                                    <div className="plan-card-image"><Package size={48} /></div>
                                    <div className="plan-card-body">
                                        <div className="plan-card-header">
                                            <h4 className="plan-card-title">{plan.nombre}</h4>
                                            <span className="plan-card-price">${plan.precio?.toLocaleString() || '0'}</span>
                                        </div>
                                        <p className="plan-card-description">{plan.descripcion || 'Sin descripción'}</p>
                                        <div className="plan-card-meta"><span><Clock size={14} />{plan.duracion_minutos || 0} min</span></div>

                                        {subplanes.length > 0 && (
                                            <div className="subplans-section">
                                                <div className="subplans-header" onClick={() => toggleExpand(plan.id)}>
                                                    {isExpanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                                                    <span className="subplans-title">Subplanes ({subplanes.length})</span>
                                                </div>
                                                {isExpanded && subplanes.map(sub => (
                                                    <div key={sub.id} className="subplan-item-full">
                                                        <div className="subplan-info">
                                                            <Folder size={14} />
                                                            <span>{sub.nombre}</span>
                                                            <span className="subplan-price">${sub.precio?.toLocaleString() || '0'}</span>
                                                        </div>
                                                        <div className="subplan-actions">
                                                            <button className="btn btn-ghost btn-xs" onClick={() => openPhotoModal(sub, plan)} title="Fotos"><Image size={14} /></button>
                                                            <button className="btn btn-ghost btn-xs" onClick={() => handleEdit(sub)} title="Editar"><Edit2 size={14} /></button>
                                                            <button className="btn btn-ghost btn-xs" onClick={(e) => { e.stopPropagation(); handleDelete(sub.id, true); }} title="Eliminar"><Trash2 size={14} /></button>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                    <div className="plan-card-footer">
                                        <button className="btn btn-secondary btn-sm" onClick={() => openPhotoModal(plan)}><Image size={16} />Fotos</button>
                                        <div className="plan-card-actions">
                                            <button className="btn btn-ghost btn-icon" onClick={() => handleEdit(plan)} title="Editar"><Edit2 size={16} /></button>
                                            <button className="btn btn-ghost btn-icon" onClick={(e) => { e.stopPropagation(); handleDelete(plan.id, false); }} title="Eliminar"><Trash2 size={16} /></button>
                                        </div>
                                    </div>
                                </div>
                            )
                        })}
                    </div>
                )}
            </div></div>

            {/* Plan Modal */}
            {showModal && (
                <div className="modal-overlay" onClick={() => setShowModal(false)}>
                    <div className="modal" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header"><h3 className="modal-title">{editingPlan ? 'Editar Plan' : 'Nuevo Plan'}</h3><button className="btn btn-ghost btn-icon" onClick={() => setShowModal(false)}><X size={20} /></button></div>
                        <form onSubmit={handleSubmit}><div className="modal-body">
                            <div className="form-group"><label className="form-label">Nombre *</label><input type="text" className="form-input" value={formData.nombre} onChange={(e) => setFormData({ ...formData, nombre: e.target.value })} required placeholder="Nombre del plan" /></div>
                            <div className="form-group"><label className="form-label">Descripción</label><textarea className="form-textarea" value={formData.descripcion} onChange={(e) => setFormData({ ...formData, descripcion: e.target.value })} placeholder="Descripción..." /></div>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--spacing-md)' }}>
                                <div className="form-group"><label className="form-label"><DollarSign size={16} />Precio</label><input type="number" className="form-input" value={formData.precio} onChange={(e) => setFormData({ ...formData, precio: e.target.value })} placeholder="0.00" step="0.01" min="0" /></div>
                                <div className="form-group"><label className="form-label"><Clock size={16} />Duración (min)</label><input type="number" className="form-input" value={formData.duracion_minutos} onChange={(e) => setFormData({ ...formData, duracion_minutos: e.target.value })} placeholder="60" min="0" /></div>
                            </div>
                            <div className="form-group"><label className="form-label">Plan Padre (opcional)</label>
                                <select className="form-select" value={formData.plan_padre_id} onChange={(e) => setFormData({ ...formData, plan_padre_id: e.target.value })}>
                                    <option value="">Ninguno (Plan principal)</option>
                                    {mainPlanes.filter(p => p.id !== editingPlan?.id).map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
                                </select>
                                <p className="form-help">Si seleccionas un plan padre, este será un subplan</p>
                            </div>
                        </div><div className="modal-footer"><button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancelar</button><button type="submit" className="btn btn-primary">{editingPlan ? 'Guardar' : 'Crear'}</button></div></form>
                    </div>
                </div>
            )}

            {/* Photo Modal */}
            {showPhotoModal && selectedPlan && (
                <div className="modal-overlay" onClick={() => setShowPhotoModal(false)}>
                    <div className="modal" style={{ maxWidth: '700px' }} onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <div>
                                <h3 className="modal-title">Fotos de {selectedPlan.nombre}</h3>
                                <p className="modal-subtitle"><Folder size={14} /> Carpeta: {getFolderPath(selectedPlan, selectedParentPlan)}</p>
                            </div>
                            <button className="btn btn-ghost btn-icon" onClick={() => setShowPhotoModal(false)}><X size={20} /></button>
                        </div>
                        <div className="modal-body">
                            <div className="photo-upload" onClick={() => fileInputRef.current?.click()}>
                                <input ref={fileInputRef} type="file" accept="image/*" multiple style={{ display: 'none' }} onChange={handleFileUpload} />
                                <div className="photo-upload-icon">{uploading ? <div className="spinner" style={{ width: 24, height: 24 }}></div> : <Upload size={32} />}</div>
                                <p className="photo-upload-text">{uploading ? 'Subiendo...' : 'Haz clic para subir fotos'}</p>
                                <p className="photo-upload-hint">PNG, JPG hasta 10MB</p>
                            </div>

                            {photos.length > 0 && (
                                <div className="photo-grid">
                                    {photos.map((photo) => (
                                        <div key={photo.id} className="photo-item">
                                            <img src={photo.url} alt={photo.descripcion || 'Foto'} />
                                            <div className="photo-item-overlay"><button className="btn btn-icon" onClick={() => handleDeletePhoto(photo)}><Trash2 size={18} /></button></div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}

export default Planes
