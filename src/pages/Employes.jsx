import { useEffect, useState, useRef } from 'react'
import Layout from '../components/Layout'
import api from '../api/axios'

export default function Employes() {
  const [employes, setEmployes]   = useState([])
  const [loading, setLoading]     = useState(true)
  const [search, setSearch]       = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [success, setSuccess]     = useState('')
  const [form, setForm] = useState({
    nom:'', prenom:'', email:'', password:'', role:'employe',
    departement:'', poste:'', telephone:'', chef_id:'',
  })
  const [editModal, setEditModal]   = useState(false)
  const [editForm, setEditForm]     = useState({})
  const [editId, setEditId]         = useState(null)
  // Gestion du solde de congés (admin)
  const [solde, setSolde]           = useState(null)
  const [soldeSaving, setSoldeSaving] = useState(false)
  const [toast, setToast] = useState(null)
  const empPhotoInputRef = useRef(null)
  const [uploadingEmpPhoto, setUploadingEmpPhoto] = useState(false)
  const showToast = (msg, type = 'success') => { setToast({ msg, type }); setTimeout(() => setToast(null), 3500) }

  const fetchEmployes = () => {
    setLoading(true)
    api.get('/users')
      .then(res => setEmployes(res.data))
      .catch(() => setEmployes([]))
      .finally(() => setLoading(false))
  }

  useEffect(() => { fetchEmployes() }, [])

  // Filtrer par recherche
  const filtered = employes.filter(e =>
    `${e.prenom} ${e.nom} ${e.email} ${e.departement || ''}`
      .toLowerCase()
      .includes(search.toLowerCase())
  )

  // Chefs disponibles
  const chefs = employes.filter(e => e.role === 'chef')

  // Créer un employé
 const handleCreate = async () => {
  // Validation
  if (!form.prenom.trim()) return showToast('Le prénom est obligatoire.', 'error')
  if (!form.nom.trim()) return showToast('Le nom est obligatoire.', 'error')
  if (!form.email.trim()) return showToast('L\'email est obligatoire.', 'error')
  if (!form.email.includes('@')) return showToast('Email invalide.', 'error')
  if (form.password.length < 6) return showToast('Le mot de passe doit contenir au moins 6 caractères.', 'error')

  try {
    await api.post('/register', {
      ...form,
      password_confirmation: form.password,
    })
    setModalOpen(false)
    setForm({ nom:'', prenom:'', email:'', password:'', role:'employe', departement:'', poste:'', telephone:'', chef_id:'' })
    fetchEmployes()
    showToast('Employé créé avec succès !')
  } catch (e) {
    const errors = e.response?.data?.errors
    if (errors) {
      const msg = Object.values(errors).flat().join(' — ')
      showToast(msg, 'error')
    } else {
      showToast(e.response?.data?.message || 'Erreur lors de la création.', 'error')
    }
  }
}
  // Supprimer un employé
  const handleDelete = async (id) => {
    if (!window.confirm('Supprimer cet employé ?')) return
    try {
      await api.delete(`/users/${id}`)
      fetchEmployes()
      showToast('Employé supprimé.')
    } catch (e) {
      showToast('Erreur lors de la suppression.', 'error')
    }
  }
  const openEdit = (emp) => {
  setEditId(emp.id)
  setEditForm({
    nom:         emp.nom || '',
    prenom:      emp.prenom || '',
    email:       emp.email || '',
    role:        emp.role || 'employe',
    departement: emp.departement || '',
    poste:       emp.poste || '',
    telephone:   emp.telephone || '',
    chef_id:     emp.chef_id || '',
    password:    '',
    photo_url:   emp.photo_url || null,
  })
  setSolde(null)
  // Charger le solde de congés de cet employé
  api.get(`/users/${emp.id}/conges`)
    .then(res => setSolde(res.data.solde))
    .catch(() => setSolde(null))
  setEditModal(true)
}

// Sauvegarder le solde de congés
const handleSaveSolde = async () => {
  if (!solde) return
  setSoldeSaving(true)
  try {
    const res = await api.put(`/users/${editId}/conges`, {
      annuel_total:       solde.annuel_total,
      annuel_pris:        solde.annuel_pris,
      maladie_total:      solde.maladie_total,
      maladie_pris:       solde.maladie_pris,
      exceptionnel_total: solde.exceptionnel_total,
      exceptionnel_pris:  solde.exceptionnel_pris,
    })
    setSolde(res.data.solde)
    showToast('Solde de congés mis à jour.')
  } catch (e) {
    showToast(e.response?.data?.message || 'Erreur lors de la mise à jour du solde.', 'error')
  } finally {
    setSoldeSaving(false)
  }
}

const handleUploadEmpPhoto = async (e) => {
  const file = e.target.files?.[0]
  if (!file) return
  if (file.size > 2 * 1024 * 1024) {
    showToast('La photo doit faire moins de 2 Mo.', 'error')
    e.target.value = ''
    return
  }
  setUploadingEmpPhoto(true)
  try {
    const fd = new FormData()
    fd.append('photo', file)
    const res = await api.post(`/users/${editId}/photo`, fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    setEditForm(prev => ({ ...prev, photo_url: res.data.photo_url }))
    fetchEmployes()
    showToast('Photo mise à jour.')
  } catch (err) {
    showToast(err.response?.data?.message || 'Erreur lors de l\'upload.', 'error')
  } finally {
    setUploadingEmpPhoto(false)
    e.target.value = ''
  }
}

const handleDeleteEmpPhoto = async () => {
  if (!window.confirm('Supprimer la photo de cet employé ?')) return
  try {
    await api.delete(`/users/${editId}/photo`)
    setEditForm(prev => ({ ...prev, photo_url: null }))
    fetchEmployes()
    showToast('Photo supprimée.')
  } catch {
    showToast('Erreur lors de la suppression.', 'error')
  }
}

const handleEdit = async () => {
  // Validation
  if (!editForm.prenom.trim()) return showToast('Le prénom est obligatoire.', 'error')
  if (!editForm.nom.trim()) return showToast('Le nom est obligatoire.', 'error')
  if (!editForm.email.trim()) return showToast('L\'email est obligatoire.', 'error')
  if (!editForm.email.includes('@')) return showToast('Email invalide.', 'error')
  if (editForm.password && editForm.password.length < 6) return showToast('Le mot de passe doit contenir au moins 6 caractères.', 'error')

  try {
    const data = { ...editForm }
    if (!data.password) delete data.password
    await api.put(`/users/${editId}`, data)
    setEditModal(false)
    fetchEmployes()
    showToast('Employé modifié avec succès !')
  } catch (e) {
    const errors = e.response?.data?.errors
    if (errors) {
      const msg = Object.values(errors).flat().join(' — ')
      showToast(msg, 'error')
    } else {
      showToast(e.response?.data?.message || 'Erreur lors de la modification.', 'error')
    }
  }
}
  const roleLabel = { admin:'Admin RH', chef:'Chef', employe:'Employé' }
  const roleStyle = {
    admin:   { background:'rgba(34,197,94,0.15)', color:'#22C55E', border:'1px solid rgba(34,197,94,0.25)' },
    chef:    { background:'rgba(249,115,22,0.15)', color:'#FB923C', border:'1px solid rgba(249,115,22,0.25)' },
    employe: { background:'rgba(59,130,246,0.15)', color:'#60A5FA', border:'1px solid rgba(59,130,246,0.25)' },
  }

  return (
    <Layout title="Employés">

      {/* Header */}
      <div style={styles.pageHeader}>
        <div>
          <h2 style={styles.pageTitle}>Employés</h2>
          <p style={styles.pageSub}>
            {employes.length} utilisateurs au total —&nbsp;
            {employes.filter(e=>e.role==='employe').length} employés,&nbsp;
            {employes.filter(e=>e.role==='chef').length} chefs
          </p>
        </div>
        <button onClick={() => setModalOpen(true)} style={styles.btnNew}>
          + Ajouter un employé
        </button>
      </div>

      {toast && (
        <div className="toast-enter" style={{position:'fixed',bottom:'24px',right:'24px',zIndex:9999,background:toast.type==='error'?'rgba(255,45,32,0.15)':'rgba(34,197,94,0.15)',border:`1px solid ${toast.type==='error'?'rgba(255,45,32,0.35)':'rgba(34,197,94,0.35)'}`,color:toast.type==='error'?'#FF6B63':'#22C55E',padding:'12px 20px',borderRadius:'10px',fontSize:'13px',fontWeight:500,backdropFilter:'blur(20px)',boxShadow:'0 8px 32px rgba(0,0,0,0.4)'}}>
          {toast.type==='error'?'⚠️':'✅'} {toast.msg}
        </div>
      )}

      {/* Search */}
      <div style={styles.searchWrap}>
        <span style={styles.searchIcon}>🔍</span>
        <input
          type="text"
          placeholder="Rechercher par nom, email, département..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="input-glass"
          style={styles.searchInput}
        />
      </div>

      {/* Grid */}
      {loading ? (
        <div style={styles.empGrid}>
          {[0,1,2,3,4,5].map(i => (
            <div key={i} className="skeleton" style={{height:'200px', borderRadius:'12px'}} />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div style={styles.empty}>
          <div style={{fontSize:'40px',marginBottom:'12px'}}>👥</div>
          <div style={{fontWeight:500,color:'var(--text)'}}>Aucun employé trouvé</div>
        </div>
      ) : (
        <div style={styles.empGrid}>
          {filtered.map((emp, i) => (
            <div key={i} className="card-hover" style={styles.empCard}>

              {/* Avatar + infos */}
              <div style={styles.empTop}>
                <div style={{...styles.empAvatar, background: avatarColors[i % avatarColors.length]}}>
                  {emp.photo_url
                    ? <img src={emp.photo_url} alt="" style={styles.photoImg} />
                    : <>{emp.prenom?.[0]}{emp.nom?.[0]}</>}
                </div>
                <div style={{flex:1}}>
                  <div style={styles.empName}>{emp.prenom} {emp.nom}</div>
                  <div style={styles.empPoste}>{emp.poste || 'Non défini'}</div>
                </div>
                <span style={{...styles.roleBadge, ...roleStyle[emp.role]}}>
                  {roleLabel[emp.role] || emp.role}
                </span>
              </div>

              {/* Détails */}
              <div style={styles.empDetails}>
                <div style={styles.empDetail}>
                  <span style={styles.detailIcon}>📧</span>
                  <span style={styles.detailText}>{emp.email}</span>
                </div>
                {emp.departement && (
                  <div style={styles.empDetail}>
                    <span style={styles.detailIcon}>🏢</span>
                    <span style={styles.detailText}>{emp.departement}</span>
                  </div>
                )}
                {emp.telephone && (
                  <div style={styles.empDetail}>
                    <span style={styles.detailIcon}>📞</span>
                    <span style={styles.detailText}>{emp.telephone}</span>
                  </div>
                )}
                {emp.chef && (
                  <div style={styles.empDetail}>
                    <span style={styles.detailIcon}>👔</span>
                    <span style={styles.detailText}>Chef : {emp.chef.prenom} {emp.chef.nom}</span>
                  </div>
                )}
              </div>

              {/* Actions */}
              <div style={styles.empActions}>
                <button onClick={() => openEdit(emp)} className="btn-hover" style={styles.actionBtn}>✏️ Modifier</button>
                <button
                  onClick={() => handleDelete(emp.id)}
                  className="btn-hover"
                  style={{...styles.actionBtn, ...styles.actionBtnRed}}
                >
                  🗑️ Supprimer
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* MODAL — Ajouter employé */}
      {modalOpen && (
        <div style={styles.overlay} onClick={e => e.target === e.currentTarget && setModalOpen(false)}>
          <div className="modal-enter" style={styles.modal}>
            <div style={styles.modalTitle}>Ajouter un employé</div>

            <div style={styles.formGrid}>
              <div style={styles.field}>
                <label style={styles.label}>Prénom *</label>
                <input style={styles.input} placeholder="ex: Ahmed" value={form.prenom} onChange={e=>setForm({...form,prenom:e.target.value})} />
              </div>
              <div style={styles.field}>
                <label style={styles.label}>Nom *</label>
                <input style={styles.input} placeholder="ex: Benali" value={form.nom} onChange={e=>setForm({...form,nom:e.target.value})} />
              </div>
              <div style={{...styles.field, gridColumn:'1/-1'}}>
                <label style={styles.label}>Email *</label>
                <input type="email" style={styles.input} placeholder="ex: ahmed.benali@arabsoft.com.tn" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} />
              </div>
              <div style={styles.field}>
                <label style={styles.label}>Mot de passe *</label>
                <input type="password" style={styles.input} placeholder="min. 6 caractères" value={form.password} onChange={e=>setForm({...form,password:e.target.value})} />
              </div>
              <div style={styles.field}>
                <label style={styles.label}>Rôle *</label>
                <select style={styles.input} value={form.role} onChange={e=>setForm({...form,role:e.target.value})}>
                  <option value="employe">Employé</option>
                  <option value="chef">Chef Hiérarchique</option>
                  <option value="admin">Administrateur RH</option>
                </select>
              </div>
              <div style={styles.field}>
                <label style={styles.label}>Département</label>
                <input style={styles.input} placeholder="ex: Informatique" value={form.departement} onChange={e=>setForm({...form,departement:e.target.value})} />
              </div>
              <div style={styles.field}>
                <label style={styles.label}>Poste</label>
                <input style={styles.input} placeholder="ex: Développeur" value={form.poste} onChange={e=>setForm({...form,poste:e.target.value})} />
              </div>
              <div style={styles.field}>
                <label style={styles.label}>Téléphone</label>
                <input style={styles.input} placeholder="ex: +216 71 000 000" value={form.telephone} onChange={e=>setForm({...form,telephone:e.target.value})} />
              </div>
              {form.role === 'employe' && (
                <div style={{...styles.field, gridColumn:'1/-1'}}>
                  <label style={styles.label}>Chef hiérarchique</label>
                  <select style={styles.input} value={form.chef_id} onChange={e=>setForm({...form,chef_id:e.target.value})}>
                    <option value="">-- Aucun --</option>
                    {chefs.map(c => (
                      <option key={c.id} value={c.id}>{c.prenom} {c.nom}</option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div style={styles.modalActions}>
              <button onClick={() => setModalOpen(false)} className="btn-hover" style={styles.btnCancel}>Annuler</button>
              <button
                onClick={handleCreate}
                disabled={!form.nom || !form.prenom || !form.email || !form.password}
                className="btn-hover"
                style={{...styles.btnSubmit, opacity: (!form.nom||!form.prenom||!form.email||!form.password) ? 0.6 : 1}}
              >
                Créer l'employé
              </button>
            </div>
          </div>
        </div>
      )}
      {/* MODAL — Modifier employé */}
{editModal && (
  <div style={styles.overlay} onClick={e => e.target === e.currentTarget && setEditModal(false)}>
    <div className="modal-enter" style={styles.modal}>
      <div style={styles.modalTitle}>Modifier l'employé</div>

      {/* Photo de profil */}
      <div style={styles.photoSection}>
        <div style={styles.photoPreview}>
          {editForm.photo_url
            ? <img src={editForm.photo_url} alt="" style={styles.photoImg} />
            : `${(editForm.prenom?.[0] || '')}${(editForm.nom?.[0] || '')}`.toUpperCase()}
        </div>
        <div style={{display:'flex', flexDirection:'column', gap:'8px'}}>
          <button
            type="button"
            onClick={() => !uploadingEmpPhoto && empPhotoInputRef.current?.click()}
            className="btn-hover"
            style={styles.btnChangePhoto}
          >
            📷 {uploadingEmpPhoto ? 'Envoi...' : 'Changer la photo'}
          </button>
          {editForm.photo_url && (
            <button
              type="button"
              onClick={handleDeleteEmpPhoto}
              className="btn-hover"
              style={styles.btnDeletePhoto}
            >
              Supprimer la photo
            </button>
          )}
          <input
            ref={empPhotoInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            style={{display:'none'}}
            onChange={handleUploadEmpPhoto}
          />
        </div>
      </div>

      <div style={styles.formGrid}>
        <div style={styles.field}>
          <label style={styles.label}>Prénom *</label>
          <input style={styles.input} value={editForm.prenom} onChange={e=>setEditForm({...editForm,prenom:e.target.value})} />
        </div>
        <div style={styles.field}>
          <label style={styles.label}>Nom *</label>
          <input style={styles.input} value={editForm.nom} onChange={e=>setEditForm({...editForm,nom:e.target.value})} />
        </div>
        <div style={{...styles.field, gridColumn:'1/-1'}}>
          <label style={styles.label}>Email *</label>
          <input type="email" style={styles.input} value={editForm.email} onChange={e=>setEditForm({...editForm,email:e.target.value})} />
        </div>
        <div style={styles.field}>
          <label style={styles.label}>Nouveau mot de passe</label>
          <input type="password" style={styles.input} placeholder="Laisser vide = inchangé" value={editForm.password} onChange={e=>setEditForm({...editForm,password:e.target.value})} />
        </div>
        <div style={styles.field}>
          <label style={styles.label}>Rôle *</label>
          <select style={styles.input} value={editForm.role} onChange={e=>setEditForm({...editForm,role:e.target.value})}>
            <option value="employe">Employé</option>
            <option value="chef">Chef Hiérarchique</option>
            <option value="admin">Administrateur RH</option>
          </select>
        </div>
        <div style={styles.field}>
          <label style={styles.label}>Département</label>
          <input style={styles.input} value={editForm.departement} onChange={e=>setEditForm({...editForm,departement:e.target.value})} />
        </div>
        <div style={styles.field}>
          <label style={styles.label}>Poste</label>
          <input style={styles.input} value={editForm.poste} onChange={e=>setEditForm({...editForm,poste:e.target.value})} />
        </div>
        <div style={styles.field}>
          <label style={styles.label}>Téléphone</label>
          <input style={styles.input} value={editForm.telephone} onChange={e=>setEditForm({...editForm,telephone:e.target.value})} />
        </div>
        {editForm.role === 'employe' && (
          <div style={{...styles.field, gridColumn:'1/-1'}}>
            <label style={styles.label}>Chef hiérarchique</label>
            <select style={styles.input} value={editForm.chef_id} onChange={e=>setEditForm({...editForm,chef_id:e.target.value})}>
              <option value="">-- Aucun --</option>
              {chefs.map(c => (
                <option key={c.id} value={c.id}>{c.prenom} {c.nom}</option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* ── Section SOLDE DE CONGÉS (admin) ─────────────────── */}
      {solde && (
        <div style={styles.soldeSection}>
          <div style={styles.soldeHeader}>
            <div>
              <div style={styles.soldeTitle}>🏖️ Solde de congés {solde.annee}</div>
              <div style={styles.soldeSub}>
                Modifiable par l'administrateur RH uniquement
              </div>
            </div>
          </div>

          <div style={styles.soldeGrid}>
            {/* Congé annuel */}
            <div style={{...styles.soldeCard, borderColor:'rgba(255,45,32,0.25)'}}>
              <div style={styles.soldeCardTitle}>
                <span style={{fontSize:'16px'}}>📅</span> Congé annuel
              </div>
              <div style={styles.soldeCardBody}>
                <div style={styles.soldeField}>
                  <label style={styles.soldeLabel}>Total (jours)</label>
                  <input
                    type="number" min="0" max="365"
                    style={styles.soldeInput}
                    value={solde.annuel_total}
                    onChange={e => setSolde({...solde, annuel_total: parseInt(e.target.value) || 0})}
                  />
                </div>
                <div style={styles.soldeField}>
                  <label style={styles.soldeLabel}>Pris (jours)</label>
                  <input
                    type="number" min="0" max="365"
                    style={styles.soldeInput}
                    value={solde.annuel_pris}
                    onChange={e => setSolde({...solde, annuel_pris: parseInt(e.target.value) || 0})}
                  />
                </div>
                <div style={styles.soldeRestant}>
                  Restant : <strong style={{color:'var(--accent)'}}>
                    {Math.max(0, solde.annuel_total - solde.annuel_pris)} jours
                  </strong>
                </div>
              </div>
            </div>

            {/* Congé maladie */}
            <div style={{...styles.soldeCard, borderColor:'rgba(59,130,246,0.25)'}}>
              <div style={styles.soldeCardTitle}>
                <span style={{fontSize:'16px'}}>🏥</span> Congé maladie
              </div>
              <div style={styles.soldeCardBody}>
                <div style={styles.soldeField}>
                  <label style={styles.soldeLabel}>Total (jours)</label>
                  <input
                    type="number" min="0" max="365"
                    style={styles.soldeInput}
                    value={solde.maladie_total}
                    onChange={e => setSolde({...solde, maladie_total: parseInt(e.target.value) || 0})}
                  />
                </div>
                <div style={styles.soldeField}>
                  <label style={styles.soldeLabel}>Pris (jours)</label>
                  <input
                    type="number" min="0" max="365"
                    style={styles.soldeInput}
                    value={solde.maladie_pris}
                    onChange={e => setSolde({...solde, maladie_pris: parseInt(e.target.value) || 0})}
                  />
                </div>
                <div style={styles.soldeRestant}>
                  Restant : <strong style={{color:'#3B82F6'}}>
                    {Math.max(0, solde.maladie_total - solde.maladie_pris)} jours
                  </strong>
                </div>
              </div>
            </div>

            {/* Congé exceptionnel */}
            <div style={{...styles.soldeCard, borderColor:'rgba(34,197,94,0.25)'}}>
              <div style={styles.soldeCardTitle}>
                <span style={{fontSize:'16px'}}>🎉</span> Congé exceptionnel
              </div>
              <div style={styles.soldeCardBody}>
                <div style={styles.soldeField}>
                  <label style={styles.soldeLabel}>Total (jours)</label>
                  <input
                    type="number" min="0" max="365"
                    style={styles.soldeInput}
                    value={solde.exceptionnel_total}
                    onChange={e => setSolde({...solde, exceptionnel_total: parseInt(e.target.value) || 0})}
                  />
                </div>
                <div style={styles.soldeField}>
                  <label style={styles.soldeLabel}>Pris (jours)</label>
                  <input
                    type="number" min="0" max="365"
                    style={styles.soldeInput}
                    value={solde.exceptionnel_pris}
                    onChange={e => setSolde({...solde, exceptionnel_pris: parseInt(e.target.value) || 0})}
                  />
                </div>
                <div style={styles.soldeRestant}>
                  Restant : <strong style={{color:'#22C55E'}}>
                    {Math.max(0, solde.exceptionnel_total - solde.exceptionnel_pris)} jours
                  </strong>
                </div>
              </div>
            </div>
          </div>

          <button
            onClick={handleSaveSolde}
            disabled={soldeSaving}
            className="btn-hover"
            style={{...styles.btnSaveSolde, opacity: soldeSaving ? 0.6 : 1}}
          >
            {soldeSaving ? 'Sauvegarde...' : '💾 Enregistrer les soldes de congés'}
          </button>
        </div>
      )}

      <div style={styles.modalActions}>
        <button onClick={() => setEditModal(false)} className="btn-hover" style={styles.btnCancel}>Annuler</button>
        <button onClick={handleEdit} className="btn-hover" style={styles.btnSubmit}>
          Enregistrer les modifications
        </button>
      </div>
    </div>
  </div>
)}
    </Layout>
  )
}

// ── DATA ──
const avatarColors = [
  'linear-gradient(135deg,#FF2D20,#c47c25)',
  'linear-gradient(135deg,#3B82F6,#1D4ED8)',
  'linear-gradient(135deg,#22C55E,#15803D)',
  'linear-gradient(135deg,#8B5CF6,#6D28D9)',
  'linear-gradient(135deg,#F97316,#EA580C)',
  'linear-gradient(135deg,#EC4899,#BE185D)',
]

// ── STYLES ──
const styles = {
  pageHeader:{display:'flex',alignItems:'flex-start',justifyContent:'space-between',marginBottom:'24px'},
  pageTitle:{fontFamily:'Instrument Serif, serif',fontSize:'24px',fontWeight:400,color:'var(--text)',letterSpacing:'-0.5px'},
  pageSub:{fontSize:'13px',color:'var(--text2)',marginTop:'4px'},
  btnNew:{background:'var(--accent)',color:'white',border:'none',borderRadius:'8px',padding:'10px 20px',fontSize:'13px',fontWeight:500,cursor:'pointer',fontFamily:'Inter, sans-serif',boxShadow:'0 4px 20px rgba(255,45,32,0.35)'},
  successBox:{background:'rgba(34,197,94,0.12)',border:'1px solid rgba(34,197,94,0.25)',borderRadius:'10px',padding:'12px 16px',fontSize:'13px',color:'#22C55E',marginBottom:'16px'},
  searchWrap:{position:'relative',marginBottom:'24px'},
  searchIcon:{position:'absolute',left:'14px',top:'50%',transform:'translateY(-50%)',fontSize:'14px'},
  searchInput:{width:'100%',maxWidth:'400px',background:'var(--surface)',border:'1px solid var(--border)',borderRadius:'10px',padding:'10px 14px 10px 38px',fontSize:'14px',color:'var(--text)',fontFamily:'Inter, sans-serif',outline:'none'},
  loader:{padding:'48px',textAlign:'center',color:'var(--text2)'},
  empty:{padding:'64px',textAlign:'center',color:'var(--text2)'},
  empGrid:{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:'16px'},
  empCard:{background:'var(--surface)',border:'1px solid var(--border)',borderRadius:'var(--radius)',padding:'20px',backdropFilter:'blur(20px)',transition:'background 0.2s,border-color 0.2s'},
  empTop:{display:'flex',alignItems:'center',gap:'12px',marginBottom:'16px'},
  empAvatar:{width:'44px',height:'44px',borderRadius:'10px',display:'flex',alignItems:'center',justifyContent:'center',fontSize:'14px',fontWeight:600,color:'white',flexShrink:0,overflow:'hidden'},
  empName:{fontSize:'14px',fontWeight:600,color:'var(--text)',marginBottom:'2px'},
  empPoste:{fontSize:'12px',color:'var(--text2)'},
  roleBadge:{fontSize:'10px',fontWeight:600,padding:'3px 10px',borderRadius:'20px',letterSpacing:'0.3px',whiteSpace:'nowrap'},
  empDetails:{display:'flex',flexDirection:'column',gap:'8px',marginBottom:'16px',paddingTop:'16px',borderTop:'1px solid var(--border)'},
  empDetail:{display:'flex',alignItems:'center',gap:'8px'},
  detailIcon:{fontSize:'13px',flexShrink:0},
  detailText:{fontSize:'12px',color:'var(--text2)',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'},
  empActions:{display:'flex',gap:'8px',paddingTop:'12px',borderTop:'1px solid var(--border)'},
  actionBtn:{flex:1,padding:'7px',borderRadius:'7px',fontSize:'12px',fontWeight:500,cursor:'pointer',border:'1px solid var(--border)',background:'var(--border)',color:'var(--text)',fontFamily:'Inter, sans-serif'},
  actionBtnRed:{border:'1px solid rgba(255,45,32,0.30)',background:'rgba(255,45,32,0.08)',color:'#FF6B63'},
  overlay:{position:'fixed',inset:0,background:'rgba(0,0,0,0.7)',backdropFilter:'blur(4px)',zIndex:200,display:'flex',alignItems:'center',justifyContent:'center'},
  modal:{background:'var(--bg2)',border:'1px solid var(--border)',borderRadius:'16px',padding:'36px',width:'560px',maxWidth:'90vw',maxHeight:'85vh',overflowY:'auto',boxShadow:'var(--shadow-lg)'},
  modalTitle:{fontFamily:'Instrument Serif, serif',fontSize:'22px',fontWeight:400,color:'var(--text)',marginBottom:'24px'},
  formGrid:{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'16px'},
  field:{display:'flex',flexDirection:'column'},
  label:{fontSize:'13px',fontWeight:500,color:'var(--text)',marginBottom:'8px'},
  input:{background:'var(--surface)',border:'1px solid var(--border)',borderRadius:'8px',padding:'10px 14px',fontSize:'14px',color:'var(--text)',fontFamily:'Inter, sans-serif',outline:'none'},
  modalActions:{display:'flex',gap:'10px',justifyContent:'flex-end',marginTop:'28px'},
  btnCancel:{padding:'10px 20px',borderRadius:'8px',background:'var(--border)',border:'1px solid var(--border2)',color:'var(--text)',fontFamily:'Inter, sans-serif',fontSize:'13px',cursor:'pointer'},
  btnSubmit:{padding:'10px 24px',borderRadius:'8px',background:'var(--accent)',border:'none',color:'white',fontFamily:'Inter, sans-serif',fontSize:'13px',fontWeight:500,cursor:'pointer',boxShadow:'0 4px 20px rgba(255,45,32,0.35)'},
  photoSection:{display:'flex',alignItems:'center',gap:'16px',marginBottom:'24px',paddingBottom:'20px',borderBottom:'1px solid var(--border)'},
  photoPreview:{width:'72px',height:'72px',borderRadius:'16px',background:'linear-gradient(135deg, var(--accent), #c47c25)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:'22px',fontWeight:700,color:'white',flexShrink:0,overflow:'hidden'},
  photoImg:{width:'100%',height:'100%',borderRadius:'16px',objectFit:'cover'},
  btnChangePhoto:{padding:'8px 14px',borderRadius:'7px',background:'var(--border)',border:'1px solid var(--border2)',color:'var(--text)',fontFamily:'Inter, sans-serif',fontSize:'12px',fontWeight:500,cursor:'pointer'},
  btnDeletePhoto:{padding:'6px 14px',borderRadius:'7px',background:'rgba(255,45,32,0.08)',border:'1px solid rgba(255,45,32,0.25)',color:'#FF6B63',fontFamily:'Inter, sans-serif',fontSize:'11px',cursor:'pointer'},

  // ── Soldes de congés ────────────────────────────────────────────────
  soldeSection:{marginTop:'28px',paddingTop:'24px',borderTop:'1px solid var(--border)'},
  soldeHeader:{display:'flex',justifyContent:'space-between',alignItems:'flex-start',marginBottom:'16px'},
  soldeTitle:{fontSize:'15px',fontWeight:600,color:'var(--text)'},
  soldeSub:{fontSize:'11px',color:'var(--text3)',marginTop:'2px'},
  soldeGrid:{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:'12px',marginBottom:'16px'},
  soldeCard:{background:'var(--surface)',border:'1px solid var(--border)',borderRadius:'10px',padding:'14px'},
  soldeCardTitle:{fontSize:'12px',fontWeight:600,color:'var(--text)',marginBottom:'12px',display:'flex',alignItems:'center',gap:'6px'},
  soldeCardBody:{display:'flex',flexDirection:'column',gap:'8px'},
  soldeField:{display:'flex',flexDirection:'column',gap:'4px'},
  soldeLabel:{fontSize:'10px',color:'var(--text3)',textTransform:'uppercase',letterSpacing:'0.5px'},
  soldeInput:{background:'var(--bg2)',border:'1px solid var(--border)',borderRadius:'6px',padding:'6px 10px',fontSize:'13px',color:'var(--text)',fontFamily:'Inter, sans-serif',outline:'none',width:'100%'},
  soldeRestant:{fontSize:'11px',color:'var(--text2)',marginTop:'6px',paddingTop:'8px',borderTop:'1px solid var(--border)'},
  btnSaveSolde:{width:'100%',padding:'10px 16px',borderRadius:'8px',background:'var(--accent)',border:'none',color:'white',fontFamily:'Inter, sans-serif',fontSize:'13px',fontWeight:500,cursor:'pointer',boxShadow:'0 2px 12px rgba(255,45,32,0.25)'},
}