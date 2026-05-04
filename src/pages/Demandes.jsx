import { useEffect, useState } from 'react'
import Layout from '../components/Layout'
import { useAuth } from '../context/AuthContext'
import api from '../api/axios'

export default function Demandes() {
  const { user } = useAuth()
  const [demandes, setDemandes]   = useState([])
  const [loading, setLoading]     = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [tab, setTab]             = useState('all')
  const [success, setSuccess]     = useState(false)
  const [detailModal, setDetailModal] = useState(false)
  const [selectedDemande, setSelectedDemande] = useState(null)
  const [editModal, setEditModal] = useState(false)
  const [editForm, setEditForm] = useState({})
  const [editId, setEditId] = useState(null)
  const [toast, setToast] = useState(null)
  const showToast = (msg, type = 'success') => { setToast({ msg, type }); setTimeout(() => setToast(null), 3500) }

  // Date du jour au format YYYY-MM-DD pour bloquer les dates passées dans les inputs
  const today = new Date().toISOString().slice(0, 10)

  const [form, setForm]           = useState({
    type: '', date_debut: '', date_fin: '',
    montant: '', duree: '', motif: '',
    type_document: '', commentaire: '',
  })

  // ── Justificatif (pièce jointe) ────────────────────────────────────────────
  const [justifFile, setJustifFile] = useState(null)

  // Détermine si un justificatif est obligatoire selon le type + sous-type
  const isJustifRequired = () => {
    if (form.type === 'situation') return true
    if (form.type === 'conge' && ['Congé maladie', 'Congé exceptionnel'].includes(form.motif)) return true
    if (form.type === 'pret' && form.motif === 'Prêt personnel') return true
    return false
  }

  // Charger les demandes (silent=true → refresh sans flicker)
  const fetchDemandes = (silent = false) => {
    if (!silent) setLoading(true)
    api.get('/demandes')
      .then(res => setDemandes(res.data))
      .catch(() => { if (!silent) setDemandes([]) })
      .finally(() => setLoading(false))
  }
  // Voir détails
const openDetail = (d) => {
  setSelectedDemande(d)
  setDetailModal(true)
}

// Ouvrir modification
const openEdit = (d) => {
  setEditId(d.id)
  setEditForm({
    type:        d.type,
    date_debut:  d.date_debut ? d.date_debut.slice(0,10) : '',
    date_fin:    d.date_fin   ? d.date_fin.slice(0,10)   : '',
    montant:     d.montant    || '',
    duree:       d.duree      || '',
    motif:       d.motif      || '',
    commentaire: d.commentaire || '',
  })
  setEditModal(true)
}

// Modifier demande
const handleEdit = async () => {
  // ✅ Validation côté client des dates
  if (editForm.type === 'conge' || editForm.type === 'autorisation') {
    if (!editForm.date_debut) {
      showToast('La date de début est obligatoire.', 'error'); return
    }
    if (editForm.date_debut < today) {
      showToast('La date de début ne peut pas être dans le passé.', 'error'); return
    }
  }
  if (editForm.type === 'conge') {
    if (!editForm.date_fin) {
      showToast('La date de fin est obligatoire pour un congé.', 'error'); return
    }
    if (editForm.date_fin < editForm.date_debut) {
      showToast('La date de fin doit être postérieure ou égale à la date de début.', 'error'); return
    }
  }
  try {
    await api.put(`/demandes/${editId}`, editForm)
    setEditModal(false)
    fetchDemandes(true)
    setSuccess(true)
    setTimeout(() => setSuccess(false), 4000)
  } catch (e) {
    const msg = e?.response?.data?.errors
      ? Object.values(e.response.data.errors).flat().join(' ')
      : (e?.response?.data?.message || 'Erreur lors de la modification.')
    showToast(msg, 'error')
  }
}

// Annuler demande
const handleCancel = async (id) => {
  if (!window.confirm('Voulez-vous vraiment annuler cette demande ?')) return
  try {
    await api.delete(`/demandes/${id}`)
    fetchDemandes(true)
    showToast('Demande annulée.')
  } catch (e) {
    showToast('Erreur lors de l\'annulation.', 'error')
  }
}

// Télécharger PDF officiel (document administratif approuvé uniquement)
const handleDownload = async (demande) => {
  try {
    const token = localStorage.getItem('token')
    const { default: axios } = await import('axios')
    const response = await axios.get(
      `http://127.0.0.1:8000/api/demandes/${demande.id}/telecharger`,
      {
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/pdf' },
        responseType: 'blob',
      }
    )
    const blob     = new Blob([response.data], { type: 'application/pdf' })
    const url      = URL.createObjectURL(blob)
    const ref      = `REF-${demande.id}-${new Date().getFullYear()}`
    const slug     = (demande.motif || 'document').toLowerCase().replace(/\s+/g, '-')
    const filename = `ArabSoft-${slug}-${ref}.pdf`
    const link     = document.createElement('a')
    link.href      = url
    link.download  = filename
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    showToast('PDF téléchargé avec succès.')
  } catch (e) {
    showToast('Erreur lors du téléchargement du PDF.', 'error')
  }
}

  useEffect(() => { fetchDemandes() }, [])

  // Filtrer par tab
  const filtered = demandes.filter(d => {
    if (tab === 'all')       return true
    if (tab === 'pending')   return d.statut === 'en_attente'
    if (tab === 'approved')  return d.statut === 'approuvee'
    if (tab === 'rejected')  return d.statut === 'refusee'
    return true
  })

  // Soumettre une demande
  const handleSubmit = async () => {
    // ✅ Validation côté client des dates
    if (form.type === 'conge' || form.type === 'autorisation') {
      if (!form.date_debut) {
        showToast('La date de début est obligatoire.', 'error')
        return
      }
      if (form.date_debut < today) {
        showToast('La date de début ne peut pas être dans le passé.', 'error')
        return
      }
    }
    if (form.type === 'conge') {
      if (!form.date_fin) {
        showToast('La date de fin est obligatoire pour un congé.', 'error')
        return
      }
      if (form.date_fin < form.date_debut) {
        showToast('La date de fin doit être postérieure ou égale à la date de début.', 'error')
        return
      }
    }
    // ✅ Validation côté client du justificatif
    if (isJustifRequired() && !justifFile) {
      showToast('Un justificatif est obligatoire pour ce type de demande.', 'error')
      return
    }
    if (justifFile && justifFile.size > 5 * 1024 * 1024) {
      showToast('Le justificatif ne doit pas dépasser 5 Mo.', 'error')
      return
    }
    if (justifFile) {
      const ok = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png'].includes(justifFile.type)
      if (!ok) {
        showToast('Format invalide. PDF, JPG ou PNG uniquement.', 'error')
        return
      }
    }

    try {
      // ✅ FormData pour envoyer le fichier en multipart
      const fd = new FormData()
      fd.append('type', form.type)
      if (form.date_debut) fd.append('date_debut', form.date_debut)
      if (form.date_fin)   fd.append('date_fin',   form.date_fin)
      if (form.montant)    fd.append('montant',    form.montant)
      if (form.duree)      fd.append('duree',      form.duree)
      fd.append('motif',       form.motif || form.type_document || '')
      fd.append('commentaire', form.commentaire || '')
      if (justifFile) fd.append('piece_jointe', justifFile)

      await api.post('/demandes', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      setModalOpen(false)
      setSuccess(true)
      setForm({ type:'', date_debut:'', date_fin:'', montant:'', duree:'', motif:'', type_document:'', commentaire:'' })
      setJustifFile(null)
      fetchDemandes(true)
      setTimeout(() => setSuccess(false), 4000)
    } catch (e) {
      const msg = e?.response?.data?.errors
        ? Object.values(e.response.data.errors).flat().join(' ')
        : (e?.response?.data?.message || 'Erreur lors de la soumission. Vérifiez les champs.')
      showToast(msg, 'error')
    }
  }

  return (
    <Layout title="Mes Demandes">

      {/* Header */}
      <div style={styles.pageHeader}>
        <div>
          <h2 style={styles.pageTitle}>Mes Demandes</h2>
          <p style={styles.pageSub}>Gérez et suivez toutes vos demandes RH</p>
        </div>
              {user?.role === 'employe' && (
          <button onClick={() => setModalOpen(true)} style={styles.btnNew}>
            + Nouvelle demande
          </button>
           )}
      </div>

      {/* Success alert */}
      {success && (
        <div style={styles.successBox}>
          ✅ Votre demande a été soumise avec succès !
        </div>
      )}

      {/* Tabs */}
      <div style={styles.tabs}>
        {[
          { key:'all',      label:'Toutes' },
          { key:'pending',  label:'En attente' },
          { key:'approved', label:'Approuvées' },
          { key:'rejected', label:'Rejetées' },
        ].map(t => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            style={{...styles.tab, ...(tab === t.key ? styles.tabActive : {})}}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Table */}
      <div style={styles.tableWrap}>
        {loading ? (
          <div style={styles.loader}>⏳ Chargement...</div>
        ) : filtered.length === 0 ? (
          <div style={styles.empty}>
            <div style={{fontSize:'40px',marginBottom:'12px'}}>📭</div>
            <div style={{fontWeight:500,marginBottom:'6px'}}>Aucune demande trouvée</div>
            <div style={{fontSize:'13px',color:'var(--text3)'}}>Cliquez sur "+ Nouvelle demande" pour commencer</div>
          </div>
        ) : (
          <table style={styles.table}>
            <thead>
              <tr>
                {['Type','Détails','Date soumission','Statut','Actions'].map(h => (
                  <th key={h} style={styles.th}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((d, i) => (
                <tr key={i} className="table-row" style={styles.tr}>
                  <td style={styles.td}>
                    <span style={{...styles.typeBadge, ...typeStyle[d.type] || typeStyle.default}}>
                      {typeLabel[d.type] || d.type}
                    </span>
                  </td>
                  <td style={styles.td}>{d.motif || '—'}</td>
                  <td style={styles.td}>{new Date(d.created_at).toLocaleDateString('fr-FR')}</td>
                  <td style={styles.td}>
                    <span style={{...styles.statusBadge, ...statusStyle[d.statut]}}>
                      {statusLabel[d.statut] || d.statut}
                    </span>
                  </td>
                  <td style={styles.td}>
  <button
    onClick={() => openDetail(d)}
    className="btn-hover"
    style={styles.actionBtn}
  >
    Détails
  </button>
  {d.statut === 'en_attente' && (
    <>
      <button
        onClick={() => openEdit(d)}
        className="btn-hover"
        style={{...styles.actionBtn, marginLeft:'4px'}}
      >
        ✏️
      </button>
      <button
        onClick={() => handleCancel(d.id)}
        className="btn-hover"
        style={{...styles.actionBtn, ...styles.actionBtnRed, marginLeft:'4px'}}
      >Annuler
      </button>
    </>
  )}
</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* MODAL */}
      {toast && (
        <div className="toast-enter" style={{position:'fixed',bottom:'24px',right:'24px',zIndex:9999,background:toast.type==='error'?'rgba(255,45,32,0.15)':'rgba(34,197,94,0.15)',border:`1px solid ${toast.type==='error'?'rgba(255,45,32,0.35)':'rgba(34,197,94,0.35)'}`,color:toast.type==='error'?'#FF6B63':'#22C55E',padding:'12px 20px',borderRadius:'10px',fontSize:'13px',fontWeight:500,backdropFilter:'blur(20px)',boxShadow:'0 8px 32px rgba(0,0,0,0.4)'}}>
          {toast.type==='error'?'⚠️':'✅'} {toast.msg}
        </div>
      )}

      {modalOpen && (
        <div style={styles.overlay} onClick={e => e.target === e.currentTarget && (setModalOpen(false), setJustifFile(null))}>
          <div className="modal-enter" style={styles.modal}>
            <div style={styles.modalTitle}>Nouvelle Demande</div>

            {/* Type */}
            <div style={styles.field}>
              <label style={styles.label}>Type de demande *</label>
              <select
                style={styles.input}
                value={form.type}
                onChange={e => setForm({...form, type: e.target.value})}
              >
                <option value="">-- Sélectionner --</option>
                <option value="conge">Demande de congé</option>
                <option value="pret">Prêt / Avance sur salaire</option>
                <option value="situation">Changement de situation personnelle</option>
                <option value="autorisation">Demande d'autorisation</option>
                <option value="document">Document administratif</option>
              </select>
            </div>

            {/* Champs dynamiques selon le type */}
            {form.type === 'conge' && (
              <div style={styles.formGrid}>
                <div style={styles.field}>
                  <label style={styles.label}>Date de début *</label>
                  <input type="date" min={today} style={styles.input} value={form.date_debut} onChange={e => setForm({...form, date_debut: e.target.value})} />
                </div>
                <div style={styles.field}>
                  <label style={styles.label}>Date de fin *</label>
                  <input type="date" min={form.date_debut || today} style={styles.input} value={form.date_fin} onChange={e => setForm({...form, date_fin: e.target.value})} />
                </div>
                <div style={{...styles.field, gridColumn:'1/-1'}}>
                  <label style={styles.label}>Type de congé</label>
                  <select style={styles.input} value={form.motif} onChange={e => setForm({...form, motif: e.target.value})}>
                    <option value="">Congé annuel</option>
                    <option value="Congé maladie">Congé maladie</option>
                    <option value="Congé exceptionnel">Congé exceptionnel</option>
                    <option value="Congé sans solde">Congé sans solde</option>
                  </select>
                </div>
              </div>
            )}

            {form.type === 'pret' && (
              <div style={styles.formGrid}>
                <div style={styles.field}>
                  <label style={styles.label}>Type</label>
                  <select style={styles.input} value={form.motif} onChange={e => setForm({...form, motif: e.target.value})}>
                    <option value="Prêt personnel">Prêt personnel</option>
                    <option value="Avance sur salaire">Avance sur salaire</option>
                  </select>
                </div>
                <div style={styles.field}>
                  <label style={styles.label}>Montant (DT) *</label>
                  <input type="number" placeholder="ex: 3000" style={styles.input} value={form.montant} onChange={e => setForm({...form, montant: e.target.value})} />
                </div>
                <div style={{...styles.field, gridColumn:'1/-1'}}>
                  <label style={styles.label}>Durée de remboursement</label>
                  <select style={styles.input} value={form.duree} onChange={e => setForm({...form, duree: e.target.value})}>
                    <option value="3 mois">3 mois</option>
                    <option value="6 mois">6 mois</option>
                    <option value="12 mois">12 mois</option>
                    <option value="24 mois">24 mois</option>
                  </select>
                </div>
              </div>
            )}

            {form.type === 'autorisation' && (
              <div style={styles.formGrid}>
                <div style={styles.field}>
                  <label style={styles.label}>Date *</label>
                  <input type="date" min={today} style={styles.input} value={form.date_debut} onChange={e => setForm({...form, date_debut: e.target.value})} />
                </div>
                <div style={styles.field}>
                  <label style={styles.label}>Motif *</label>
                  <input type="text" placeholder="ex: Rendez-vous médical" style={styles.input} value={form.motif} onChange={e => setForm({...form, motif: e.target.value})} />
                </div>
              </div>
            )}

            {form.type === 'document' && (
              <div style={styles.field}>
                <label style={styles.label}>Document souhaité *</label>
                <select style={styles.input} value={form.motif} onChange={e => setForm({...form, motif: e.target.value})}>
                  <option value="Attestation de travail">Attestation de travail</option>
                  <option value="Attestation de salaire">Attestation de salaire</option>
                  <option value="Bulletin de paie">Bulletin de paie</option>
                  <option value="Certificat de présence">Certificat de présence</option>
                </select>
              </div>
            )}

            {form.type === 'situation' && (
              <div style={styles.field}>
                <label style={styles.label}>Nature du changement *</label>
                <select style={styles.input} value={form.motif} onChange={e => setForm({...form, motif: e.target.value})}>
                  <option value="Changement d'adresse">Changement d'adresse</option>
                  <option value="Mariage">Mariage</option>
                  <option value="Naissance">Naissance</option>
                  <option value="Divorce">Divorce</option>
                </select>
              </div>
            )}

            {/* Justificatif — uniquement pour les types qui peuvent en avoir un */}
            {form.type && form.type !== 'document' && (
              <div style={styles.field}>
                <label style={styles.label}>
                  Justificatif {isJustifRequired() ? <span style={{color:'var(--accent)'}}>*</span> : <span style={{color:'var(--text3)'}}>(optionnel)</span>}
                </label>
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                  onChange={e => setJustifFile(e.target.files?.[0] || null)}
                  style={{...styles.input, padding:'8px 10px', cursor:'pointer'}}
                />
                {justifFile && (
                  <div style={{fontSize:'12px', color:'var(--accent)', marginTop:'6px', fontWeight:500}}>
                    📎 {justifFile.name} · {(justifFile.size/1024).toFixed(0)} Ko
                  </div>
                )}
                <div style={{fontSize:'11px', color:'var(--text3)', marginTop:'4px'}}>
                  Formats acceptés : PDF, JPG, PNG · Max 5 Mo
                  {isJustifRequired() && ' · Obligatoire pour ce type de demande'}
                </div>
              </div>
            )}

            {/* Commentaire */}
            {form.type && (
              <div style={styles.field}>
                <label style={styles.label}>Commentaire (optionnel)</label>
                <textarea
                  rows={3}
                  placeholder="Informations complémentaires..."
                  style={{...styles.input, resize:'vertical'}}
                  value={form.commentaire}
                  onChange={e => setForm({...form, commentaire: e.target.value})}
                />
              </div>
            )}

            {/* Actions */}
            <div style={styles.modalActions}>
              <button onClick={() => { setModalOpen(false); setJustifFile(null) }} className="btn-hover" style={styles.btnCancel}>Annuler</button>
              <button
                onClick={handleSubmit}
                disabled={!form.type}
                className="btn-hover"
                style={{...styles.btnSubmit, opacity: !form.type ? 0.6 : 1}}
              >
                Soumettre la demande
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL — Détails */}
{detailModal && selectedDemande && (
  <div style={styles.overlay} onClick={e => e.target === e.currentTarget && setDetailModal(false)}>
    <div className="modal-enter" style={styles.modal}>
      <div style={styles.modalTitle}>Détails de la demande</div>

      <div style={{display:'flex',flexDirection:'column',gap:'0'}}>
        {[
          ['Type',            typeLabel[selectedDemande.type] || selectedDemande.type],
          ['Statut',          statusLabel[selectedDemande.statut] || selectedDemande.statut],
          ['Motif / Détails', selectedDemande.motif || '—'],
          ['Date début',      selectedDemande.date_debut ? new Date(selectedDemande.date_debut).toLocaleDateString('fr-FR') : '—'],
          ['Date fin',        selectedDemande.date_fin   ? new Date(selectedDemande.date_fin).toLocaleDateString('fr-FR')   : '—'],
          ['Montant',         selectedDemande.montant    ? `${selectedDemande.montant} DT` : '—'],
          ['Durée',           selectedDemande.duree      || '—'],
          ['Commentaire',     selectedDemande.commentaire || '—'],
          ['Soumise le',      new Date(selectedDemande.created_at).toLocaleDateString('fr-FR')],
        ].map(([k, v]) => (
          <div key={k} style={{display:'flex',justifyContent:'space-between',padding:'12px 0',borderBottom:'1px solid var(--border)',fontSize:'14px'}}>
            <span style={{color:'var(--text2)',fontWeight:500}}>{k}</span>
            <span style={{color:'var(--text)',fontWeight:500,textAlign:'right',maxWidth:'280px'}}>{v}</span>
          </div>
        ))}
      </div>

      {/* Lien justificatif */}
      {selectedDemande.piece_jointe_url && (
        <a
          href={selectedDemande.piece_jointe_url}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-hover"
          style={{
            display:'inline-flex',
            alignItems:'center',
            gap:'8px',
            marginTop:'16px',
            padding:'10px 14px',
            background:'var(--accent-light)',
            color:'var(--accent)',
            border:'1px solid var(--accent)',
            borderRadius:'10px',
            fontSize:'13px',
            fontWeight:600,
            textDecoration:'none',
            alignSelf:'flex-start',
          }}
        >
          📎 Voir le justificatif
        </a>
      )}

      <div style={{...styles.modalActions, marginTop:'24px'}}>
        <button onClick={() => setDetailModal(false)} className="btn-hover" style={styles.btnCancel}>Fermer</button>
        {selectedDemande.type === 'document' &&
         (selectedDemande.statut === 'approuvee' || selectedDemande.statut === 'approuvee_direct') && (
          <button
            onClick={() => handleDownload(selectedDemande)}
            className="btn-hover"
            style={styles.btnDownload}
          >
            📄 Télécharger PDF
          </button>
        )}
        {selectedDemande.statut === 'en_attente' && (
          <button
            onClick={() => { setDetailModal(false); openEdit(selectedDemande) }}
            className="btn-hover"
            style={styles.btnSubmit}
          >
            ✏️ Modifier
          </button>
        )}
      </div>
    </div>
  </div>
)}

{/* MODAL — Modifier demande */}
{editModal && (
  <div style={styles.overlay} onClick={e => e.target === e.currentTarget && setEditModal(false)}>
    <div className="modal-enter" style={styles.modal}>
      <div style={styles.modalTitle}>Modifier la demande</div>

      {editForm.type === 'conge' && (
        <div style={styles.formGrid}>
          <div style={styles.field}>
            <label style={styles.label}>Date de début</label>
            <input type="date" min={today} style={styles.input} value={editForm.date_debut} onChange={e=>setEditForm({...editForm,date_debut:e.target.value})} />
          </div>
          <div style={styles.field}>
            <label style={styles.label}>Date de fin</label>
            <input type="date" min={editForm.date_debut || today} style={styles.input} value={editForm.date_fin} onChange={e=>setEditForm({...editForm,date_fin:e.target.value})} />
          </div>
          <div style={{...styles.field,gridColumn:'1/-1'}}>
            <label style={styles.label}>Type de congé</label>
            <select style={styles.input} value={editForm.motif} onChange={e=>setEditForm({...editForm,motif:e.target.value})}>
              <option value="Congé annuel">Congé annuel</option>
              <option value="Congé maladie">Congé maladie</option>
              <option value="Congé exceptionnel">Congé exceptionnel</option>
              <option value="Congé sans solde">Congé sans solde</option>
            </select>
          </div>
        </div>
      )}

      {editForm.type === 'pret' && (
        <div style={styles.formGrid}>
          <div style={styles.field}>
            <label style={styles.label}>Montant (DT)</label>
            <input type="number" style={styles.input} value={editForm.montant} onChange={e=>setEditForm({...editForm,montant:e.target.value})} />
          </div>
          <div style={styles.field}>
            <label style={styles.label}>Durée</label>
            <select style={styles.input} value={editForm.duree} onChange={e=>setEditForm({...editForm,duree:e.target.value})}>
              <option value="3 mois">3 mois</option>
              <option value="6 mois">6 mois</option>
              <option value="12 mois">12 mois</option>
              <option value="24 mois">24 mois</option>
            </select>
          </div>
        </div>
      )}

      {editForm.type === 'autorisation' && (
        <div style={styles.formGrid}>
          <div style={styles.field}>
            <label style={styles.label}>Date</label>
            <input type="date" min={today} style={styles.input} value={editForm.date_debut} onChange={e=>setEditForm({...editForm,date_debut:e.target.value})} />
          </div>
          <div style={styles.field}>
            <label style={styles.label}>Motif</label>
            <input type="text" style={styles.input} value={editForm.motif} onChange={e=>setEditForm({...editForm,motif:e.target.value})} />
          </div>
        </div>
      )}

      {editForm.type === 'document' && (
        <div style={styles.field}>
          <label style={styles.label}>Document souhaité</label>
          <select style={styles.input} value={editForm.motif} onChange={e=>setEditForm({...editForm,motif:e.target.value})}>
            <option value="Attestation de travail">Attestation de travail</option>
            <option value="Attestation de salaire">Attestation de salaire</option>
            <option value="Bulletin de paie">Bulletin de paie</option>
            <option value="Certificat de présence">Certificat de présence</option>
          </select>
        </div>
      )}

      {editForm.type === 'situation' && (
        <div style={styles.field}>
          <label style={styles.label}>Nature du changement</label>
          <select style={styles.input} value={editForm.motif} onChange={e=>setEditForm({...editForm,motif:e.target.value})}>
            <option value="Changement d'adresse">Changement d'adresse</option>
            <option value="Mariage">Mariage</option>
            <option value="Naissance">Naissance</option>
            <option value="Divorce">Divorce</option>
          </select>
        </div>
      )}

      <div style={{...styles.field, marginTop:'16px'}}>
        <label style={styles.label}>Commentaire</label>
        <textarea
          rows={3}
          style={{...styles.input, resize:'vertical'}}
          value={editForm.commentaire}
          onChange={e=>setEditForm({...editForm,commentaire:e.target.value})}
        />
      </div>

      <div style={styles.modalActions}>
        <button onClick={() => setEditModal(false)} className="btn-hover" style={styles.btnCancel}>Annuler</button>
        <button onClick={handleEdit} className="btn-hover" style={styles.btnSubmit}>
          Enregistrer
        </button>
      </div>
    </div>
  </div>
)}
    </Layout>
  )
}

// ── DATA ──
const typeLabel = {
  conge:'Congé annuel', pret:'Prêt', situation:'Situation',
  autorisation:'Autorisation', document:'Document',
}

const typeStyle = {
  conge:       { background:'rgba(59,130,246,0.15)', color:'#60A5FA', border:'1px solid rgba(59,130,246,0.25)' },
  pret:        { background:'rgba(139,92,246,0.15)', color:'#A78BFA', border:'1px solid rgba(139,92,246,0.25)' },
  situation:   { background:'rgba(249,115,22,0.15)', color:'#FB923C', border:'1px solid rgba(249,115,22,0.25)' },
  autorisation:{ background:'rgba(147,51,234,0.15)', color:'#C084FC', border:'1px solid rgba(147,51,234,0.25)' },
  document:    { background:'rgba(34,197,94,0.15)', color:'#4ADE80', border:'1px solid rgba(34,197,94,0.25)' },
  default:     { background:'var(--border)', color:'var(--text2)' },
}

const statusLabel = {
  en_attente:'En attente', approuvee:'Approuvée',
  refusee:'Rejetée', valide_chef:'Validée chef',
}

const statusStyle = {
  en_attente:  { background:'rgba(234,88,12,0.15)', color:'#EA580C', border:'1px solid rgba(234,88,12,0.25)' },
  approuvee:   { background:'rgba(34,197,94,0.15)', color:'#22C55E', border:'1px solid rgba(34,197,94,0.25)' },
  refusee:     { background:'rgba(255,45,32,0.15)', color:'#FF6B63', border:'1px solid rgba(255,45,32,0.25)' },
  valide_chef: { background:'rgba(59,130,246,0.15)', color:'#60A5FA', border:'1px solid rgba(59,130,246,0.25)' },
}

// ── STYLES ──
const styles = {
  pageHeader:{display:'flex',alignItems:'flex-start',justifyContent:'space-between',marginBottom:'24px'},
  pageTitle:{fontFamily:'Instrument Serif, serif',fontSize:'24px',fontWeight:400,color:'var(--text)',letterSpacing:'-0.5px'},
  pageSub:{fontSize:'13px',color:'var(--text2)',marginTop:'4px'},
  btnNew:{background:'var(--accent)',color:'white',border:'none',borderRadius:'8px',padding:'10px 20px',fontSize:'13px',fontWeight:500,cursor:'pointer',fontFamily:'Inter, sans-serif',boxShadow:'0 4px 20px rgba(255,45,32,0.35)'},
  successBox:{background:'rgba(34,197,94,0.12)',border:'1px solid rgba(34,197,94,0.25)',borderRadius:'10px',padding:'12px 16px',fontSize:'13px',color:'#22C55E',marginBottom:'16px'},
  tabs:{display:'flex',gap:'4px',marginBottom:'20px',background:'var(--surface)',borderRadius:'10px',padding:'4px',width:'fit-content',border:'1px solid var(--border)'},
  tab:{padding:'7px 16px',borderRadius:'7px',fontSize:'13px',fontWeight:500,cursor:'pointer',color:'var(--text2)',border:'none',background:'none',fontFamily:'Inter, sans-serif'},
  tabActive:{background:'var(--border)',color:'var(--text)',border:'1px solid var(--border)'},
  tableWrap:{background:'var(--surface)',border:'1px solid var(--border)',borderRadius:'var(--radius)',overflow:'hidden'},
  loader:{padding:'48px',textAlign:'center',color:'var(--text2)'},
  empty:{padding:'64px',textAlign:'center',color:'var(--text2)'},
  table:{width:'100%',borderCollapse:'collapse'},
  th:{padding:'12px 16px',textAlign:'left',fontSize:'11px',textTransform:'uppercase',letterSpacing:'0.8px',color:'var(--text2)',background:'var(--border)',borderBottom:'1px solid var(--border)',fontWeight:600},
  tr:{borderBottom:'1px solid var(--surface)'},
  td:{padding:'14px 16px',fontSize:'13px',color:'var(--text)'},
  typeBadge:{fontSize:'11px',padding:'3px 10px',borderRadius:'6px',fontWeight:500},
  statusBadge:{fontSize:'10px',fontWeight:600,padding:'3px 10px',borderRadius:'20px',letterSpacing:'0.3px',textTransform:'uppercase'},
  actionBtn:{padding:'5px 12px',borderRadius:'6px',fontSize:'11px',fontWeight:500,cursor:'pointer',border:'1px solid var(--border)',background:'var(--surface)',color:'var(--text)',fontFamily:'Inter, sans-serif',marginRight:'4px'},
  actionBtnRed:{borderColor:'rgba(255,45,32,0.40)',color:'#FF6B63',background:'rgba(255,45,32,0.08)'},
  overlay:{position:'fixed',inset:0,background:'rgba(0,0,0,0.7)',backdropFilter:'blur(4px)',zIndex:200,display:'flex',alignItems:'center',justifyContent:'center'},
  modal:{background:'var(--bg2)',border:'1px solid var(--border)',borderRadius:'16px',padding:'36px',width:'520px',maxWidth:'90vw',maxHeight:'85vh',overflowY:'auto',boxShadow:'var(--shadow-lg)'},
  modalTitle:{fontFamily:'Instrument Serif, serif',fontSize:'22px',fontWeight:400,color:'var(--text)',marginBottom:'24px'},
  formGrid:{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'16px'},
  field:{marginBottom:'16px'},
  label:{display:'block',fontSize:'13px',fontWeight:500,color:'var(--text)',marginBottom:'8px'},
  input:{width:'100%',background:'var(--surface)',border:'1px solid var(--border)',borderRadius:'8px',padding:'10px 14px',fontSize:'14px',color:'var(--text)',fontFamily:'Inter, sans-serif',outline:'none'},
  modalActions:{display:'flex',gap:'10px',justifyContent:'flex-end',marginTop:'28px'},
  btnCancel:{padding:'10px 20px',borderRadius:'8px',background:'var(--border)',border:'1px solid var(--border2)',color:'var(--text)',fontFamily:'Inter, sans-serif',fontSize:'13px',cursor:'pointer'},
  btnSubmit:{padding:'10px 24px',borderRadius:'8px',background:'var(--accent)',border:'none',color:'white',fontFamily:'Inter, sans-serif',fontSize:'13px',fontWeight:500,cursor:'pointer',boxShadow:'0 4px 20px rgba(255,45,32,0.35)'},
  btnDownload:{padding:'10px 20px',borderRadius:'8px',background:'rgba(34,197,94,0.12)',border:'1px solid rgba(34,197,94,0.30)',color:'#22C55E',fontFamily:'Inter, sans-serif',fontSize:'13px',fontWeight:500,cursor:'pointer'},
}