import { useEffect, useState } from 'react'
import Layout from '../components/Layout'
import { useAuth } from '../context/AuthContext'
import api from '../api/axios'

export default function AllDemandes() {
  const { user } = useAuth()
  const [demandes, setDemandes]           = useState([])
  const [loading, setLoading]             = useState(true)
  const [tab, setTab]                     = useState('all')
  const [selectedDemande, setSelected]    = useState(null)   // demande sélectionnée pour la modale
  const [commentaire, setCommentaire]     = useState('')     // commentaire lors d'une action
  const [actionLoading, setActionLoading] = useState(false)
  const [toast, setToast] = useState(null)
  const showToast = (msg, type = 'success') => { setToast({ msg, type }); setTimeout(() => setToast(null), 3500) }

  // Rechargement intelligent : loading=true uniquement au premier chargement,
  // les refresh après action gardent l'ancienne liste visible (pas de flicker)
  const fetchDemandes = (silent = false) => {
    if (!silent) setLoading(true)
    api.get('/demandes')
      .then(res => setDemandes(res.data))
      .catch(() => { if (!silent) setDemandes([]) })
      .finally(() => setLoading(false))
  }

  useEffect(() => { fetchDemandes() }, [])

  // Filtrer par onglet
  const filtered = demandes.filter(d => {
    if (tab === 'all')      return true
    if (tab === 'pending')  return d.statut === 'en_attente'
    if (tab === 'approved') return d.statut === 'approuvee' || d.statut === 'approuvee_direct'
    if (tab === 'rejected') return d.statut === 'refusee'
    if (tab === 'chef')     return d.statut === 'valide_chef'
    return true
  })

  // Vérifier si l'utilisateur peut agir sur cette demande
  const canAct = (d) => {
    if (user?.role === 'admin') {
      return d.statut === 'en_attente' || d.statut === 'valide_chef'
    }
    if (user?.role === 'chef') {
      return d.statut === 'en_attente' &&
        (d.type === 'conge' || d.type === 'autorisation')
    }
    return false
  }

  // Approuver ou refuser depuis la modale
  const handleAction = async (id, action) => {
    setActionLoading(true)
    try {
      let statut
      if (action === 'approuver') {
        statut = user?.role === 'chef' ? 'valide_chef' : 'approuvee'
      } else {
        statut = 'refusee'
      }

      // Champ commentaire selon le rôle
      const payload = { statut }
      if (user?.role === 'chef' && commentaire)  payload.commentaire_chef  = commentaire
      if (user?.role === 'admin' && commentaire) payload.commentaire_admin = commentaire

      await api.put(`/demandes/${id}`, payload)
      setSelected(null)
      setCommentaire('')
      fetchDemandes(true)  // Silent refresh — pas de flicker
      showToast('Décision enregistrée avec succès.')
    } catch {
      showToast('Erreur lors de la mise à jour.', 'error')
    } finally {
      setActionLoading(false)
    }
  }

  // Fermer la modale
  const closeModal = () => {
    setSelected(null)
    setCommentaire('')
  }

  return (
    <Layout title="Toutes les Demandes">

      {/* ── Header ── */}
      <div style={styles.pageHeader}>
        <div>
          <h2 style={styles.pageTitle}>Toutes les Demandes</h2>
          <p style={styles.pageSub}>Traitement et validation des demandes du personnel</p>
        </div>
        <div style={styles.countBadge}>
          {demandes.filter(d => d.statut === 'en_attente').length} en attente
        </div>
      </div>

      {/* ── Tabs ── */}
      <div style={styles.tabs}>
        {[
          { key:'all',      label:'Toutes',        count: demandes.length },
          { key:'pending',  label:'En attente',     count: demandes.filter(d=>d.statut==='en_attente').length },
          ...(user?.role === 'admin' ? [
            { key:'chef', label:'Validées chef',    count: demandes.filter(d=>d.statut==='valide_chef').length },
          ] : [
            { key:'chef', label:'En attente admin', count: demandes.filter(d=>d.statut==='valide_chef').length },
          ]),
          { key:'approved', label:'Approuvées',     count: demandes.filter(d=>d.statut==='approuvee'||d.statut==='approuvee_direct').length },
          { key:'rejected', label:'Rejetées',       count: demandes.filter(d=>d.statut==='refusee').length },
        ].map(t => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            style={{...styles.tab, ...(tab === t.key ? styles.tabActive : {})}}
          >
            {t.label}
            {t.count > 0 && (
              <span style={{...styles.tabCount, ...(tab === t.key ? styles.tabCountActive : {})}}>
                {t.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* ── Table ── */}
      <div style={styles.tableWrap}>
        {loading ? (
          <div style={styles.loader}>⏳ Chargement...</div>
        ) : filtered.length === 0 ? (
          <div style={styles.empty}>
            <div style={{fontSize:'40px',marginBottom:'12px'}}>📭</div>
            <div style={{fontWeight:500,color:'var(--text)'}}>Aucune demande trouvée</div>
          </div>
        ) : (
          <table style={styles.table}>
            <thead>
              <tr>
                {['Employé','Type','Détails','Date','Statut','Actions'].map(h => (
                  <th key={h} style={styles.th}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((d, i) => (
                <tr
                  key={i}
                  className="table-row"
                  style={{borderBottom:'1px solid var(--border)', cursor:'pointer'}}
                  onClick={() => setSelected(d)}
                >
                  {/* Employé */}
                  <td style={styles.td}>
                    <div style={styles.empCell}>
                      <div style={styles.empAvatar}>
                        {d.employee?.prenom?.[0]}{d.employee?.nom?.[0]}
                      </div>
                      <div>
                        <div style={{fontSize:'13px',fontWeight:500,color:'var(--text)'}}>
                          {d.employee?.prenom} {d.employee?.nom}
                        </div>
                        <div style={{fontSize:'11px',color:'var(--text2)'}}>
                          {d.employee?.departement || 'N/A'}
                        </div>
                      </div>
                    </div>
                  </td>

                  {/* Type */}
                  <td style={styles.td}>
                    <span style={{...styles.typeBadge, ...typeStyle[d.type] || typeStyle.default}}>
                      {typeLabel[d.type] || d.type}
                    </span>
                  </td>

                  {/* Détails */}
                  <td style={styles.td}>
                    <div style={{fontSize:'13px',color:'var(--text)'}}>
                      {d.motif || d.type_document || '—'}
                    </div>
                    {d.date_debut && (
                      <div style={{fontSize:'11px',color:'var(--text2)',marginTop:'2px'}}>
                        {new Date(d.date_debut).toLocaleDateString('fr-FR')}
                        {d.date_fin && ` → ${new Date(d.date_fin).toLocaleDateString('fr-FR')}`}
                      </div>
                    )}
                    {d.montant && (
                      <div style={{fontSize:'11px',color:'var(--text2)',marginTop:'2px'}}>
                        💰 {d.montant} DT {d.duree && `· ${d.duree}`}
                      </div>
                    )}
                  </td>

                  {/* Date */}
                  <td style={styles.td}>
                    <div style={{fontSize:'13px',color:'var(--text2)'}}>
                      {new Date(d.created_at).toLocaleDateString('fr-FR')}
                    </div>
                  </td>

                  {/* Statut */}
                  <td style={styles.td}>
                    <span style={{...styles.statusBadge, ...statusStyle[d.statut]}}>
                      {statusLabel[d.statut] || d.statut}
                    </span>
                  </td>

                  {/* Actions */}
                  <td style={styles.td} onClick={e => e.stopPropagation()}>
                    <button
                      onClick={() => setSelected(d)}
                      style={styles.btnView}
                    >
                      👁 Voir
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* ── Modale détails ── */}
      {toast && (
        <div className="toast-enter" style={{position:'fixed',bottom:'24px',right:'24px',zIndex:9999,background:toast.type==='error'?'rgba(255,45,32,0.15)':'rgba(34,197,94,0.15)',border:`1px solid ${toast.type==='error'?'rgba(255,45,32,0.35)':'rgba(34,197,94,0.35)'}`,color:toast.type==='error'?'#FF6B63':'#22C55E',padding:'12px 20px',borderRadius:'10px',fontSize:'13px',fontWeight:500,backdropFilter:'blur(20px)',boxShadow:'0 8px 32px rgba(0,0,0,0.4)'}}>
          {toast.type==='error'?'⚠️':'✅'} {toast.msg}
        </div>
      )}

      {selectedDemande && (
        <div style={styles.overlay} onClick={closeModal}>
          <div className="modal-enter" style={styles.modal} onClick={e => e.stopPropagation()}>

            {/* En-tête modale */}
            <div style={styles.modalHeader}>
              <div>
                <span style={{...styles.typeBadge, ...typeStyle[selectedDemande.type] || typeStyle.default, fontSize:'12px'}}>
                  {typeLabel[selectedDemande.type] || selectedDemande.type}
                </span>
                <h3 style={styles.modalTitle}>Détails de la Demande #{selectedDemande.id}</h3>
              </div>
              <button onClick={closeModal} style={styles.btnClose}>✕</button>
            </div>

            <div style={styles.modalBody}>

              {/* Infos employé */}
              <div style={styles.section}>
                <div style={styles.sectionTitle}>👤 Employé</div>
                <div style={styles.infoGrid}>
                  <InfoRow label="Nom complet"   value={`${selectedDemande.employee?.prenom} ${selectedDemande.employee?.nom}`} />
                  <InfoRow label="Département"   value={selectedDemande.employee?.departement || '—'} />
                  <InfoRow label="Poste"         value={selectedDemande.employee?.poste || '—'} />
                  <InfoRow label="Email"         value={selectedDemande.employee?.email || '—'} />
                </div>
              </div>

              {/* Détails demande */}
              <div style={styles.section}>
                <div style={styles.sectionTitle}>📋 Détails de la demande</div>
                <div style={styles.infoGrid}>
                  <InfoRow label="Type"          value={typeLabel[selectedDemande.type] || selectedDemande.type} />
                  <InfoRow label="Statut"        value={statusLabel[selectedDemande.statut] || selectedDemande.statut} />
                  <InfoRow label="Soumise le"    value={new Date(selectedDemande.created_at).toLocaleDateString('fr-FR')} />
                  {selectedDemande.motif        && <InfoRow label="Motif"           value={selectedDemande.motif} />}
                  {selectedDemande.type_document && <InfoRow label="Type document"   value={selectedDemande.type_document} />}
                  {selectedDemande.date_debut   && <InfoRow label="Date début"       value={new Date(selectedDemande.date_debut).toLocaleDateString('fr-FR')} />}
                  {selectedDemande.date_fin     && <InfoRow label="Date fin"         value={new Date(selectedDemande.date_fin).toLocaleDateString('fr-FR')} />}
                  {selectedDemande.montant      && <InfoRow label="Montant"          value={`${selectedDemande.montant} DT`} />}
                  {selectedDemande.duree        && <InfoRow label="Durée"            value={`${selectedDemande.duree} mois`} />}
                </div>
              </div>

              {/* Justificatif (pièce jointe) */}
              {selectedDemande.piece_jointe_url && (
                <div style={styles.section}>
                  <div style={styles.sectionTitle}>📎 Justificatif</div>
                  <a
                    href={selectedDemande.piece_jointe_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-hover"
                    style={{
                      display:'inline-flex',
                      alignItems:'center',
                      gap:'8px',
                      padding:'10px 14px',
                      background:'var(--accent-light)',
                      color:'var(--accent)',
                      border:'1px solid var(--accent)',
                      borderRadius:'10px',
                      fontSize:'13px',
                      fontWeight:600,
                      textDecoration:'none',
                    }}
                  >
                    📎 Voir le justificatif
                  </a>
                </div>
              )}

              {/* Commentaires existants */}
              {(selectedDemande.commentaire_chef || selectedDemande.commentaire_admin) && (
                <div style={styles.section}>
                  <div style={styles.sectionTitle}>💬 Commentaires</div>
                  {selectedDemande.commentaire_chef && (
                    <div style={styles.commentBox}>
                      <div style={styles.commentLabel}>Chef hiérarchique</div>
                      <div style={styles.commentText}>{selectedDemande.commentaire_chef}</div>
                    </div>
                  )}
                  {selectedDemande.commentaire_admin && (
                    <div style={{...styles.commentBox, borderLeftColor:'var(--accent)'}}>
                      <div style={styles.commentLabel}>Administrateur RH</div>
                      <div style={styles.commentText}>{selectedDemande.commentaire_admin}</div>
                    </div>
                  )}
                </div>
              )}

              {/* Zone action (si autorisé) */}
              {canAct(selectedDemande) && (
                <div style={styles.section}>
                  <div style={styles.sectionTitle}>✏️ Votre décision</div>
                  <textarea
                    className="input-glass"
                    style={styles.commentInput}
                    placeholder="Commentaire (optionnel) — visible par l'employé"
                    value={commentaire}
                    onChange={e => setCommentaire(e.target.value)}
                    rows={3}
                  />
                  <div style={styles.actionBtns}>
                    <button
                      onClick={() => handleAction(selectedDemande.id, 'approuver')}
                      className="btn-hover"
                      style={styles.btnApprove}
                      disabled={actionLoading}
                    >
                      ✓ {user?.role === 'chef' ? 'Valider pour admin' : 'Approuver définitivement'}
                    </button>
                    <button
                      onClick={() => handleAction(selectedDemande.id, 'refuser')}
                      className="btn-hover"
                      style={styles.btnReject}
                      disabled={actionLoading}
                    >
                      ✗ Refuser
                    </button>
                  </div>
                </div>
              )}

            </div>
          </div>
        </div>
      )}

    </Layout>
  )
}

// Composant ligne d'info réutilisable
function InfoRow({ label, value }) {
  return (
    <div style={{ display:'flex', flexDirection:'column', gap:'2px' }}>
      <span style={{ fontSize:'11px', color:'var(--text3)', textTransform:'uppercase', letterSpacing:'0.5px', fontWeight:600 }}>{label}</span>
      <span style={{ fontSize:'13px', color:'var(--text)', fontWeight:500 }}>{value}</span>
    </div>
  )
}

// ── DATA ──
const typeLabel = {
  conge:'Congé', pret:'Prêt', situation:'Situation',
  autorisation:'Autorisation', document:'Document',
}
const typeStyle = {
  conge:        { background:'rgba(59,130,246,0.15)', color:'#60A5FA', border:'1px solid rgba(59,130,246,0.25)' },
  pret:         { background:'rgba(139,92,246,0.15)', color:'#A78BFA', border:'1px solid rgba(139,92,246,0.25)' },
  situation:    { background:'rgba(249,115,22,0.15)', color:'#FB923C', border:'1px solid rgba(249,115,22,0.25)' },
  autorisation: { background:'rgba(147,51,234,0.15)', color:'#C084FC', border:'1px solid rgba(147,51,234,0.25)' },
  document:     { background:'rgba(34,197,94,0.15)', color:'#4ADE80', border:'1px solid rgba(34,197,94,0.25)' },
  default:      { background:'var(--border)', color:'var(--text2)' },
}
const statusLabel = {
  en_attente:       'En attente',
  valide_chef:      'Validée chef',
  approuvee:        'Approuvée',
  approuvee_direct: 'Approuvée',
  refusee:          'Rejetée',
}
const statusStyle = {
  en_attente:       { background:'rgba(234,88,12,0.15)', color:'#EA580C', border:'1px solid rgba(234,88,12,0.25)' },
  valide_chef:      { background:'rgba(59,130,246,0.15)', color:'#60A5FA', border:'1px solid rgba(59,130,246,0.25)' },
  approuvee:        { background:'rgba(34,197,94,0.15)', color:'#22C55E', border:'1px solid rgba(34,197,94,0.25)' },
  approuvee_direct: { background:'rgba(34,197,94,0.15)', color:'#22C55E', border:'1px solid rgba(34,197,94,0.25)' },
  refusee:          { background:'rgba(255,45,32,0.15)', color:'#FF6B63', border:'1px solid rgba(255,45,32,0.25)' },
}

// ── STYLES ──
const styles = {
  pageHeader:    { display:'flex', alignItems:'flex-start', justifyContent:'space-between', marginBottom:'24px' },
  pageTitle:     { fontFamily:'Instrument Serif, serif', fontSize:'24px', fontWeight:400, color:'var(--text)', letterSpacing:'-0.5px' },
  pageSub:       { fontSize:'13px', color:'var(--text2)', marginTop:'4px' },
  countBadge:    { background:'rgba(234,88,12,0.15)', border:'1px solid rgba(234,88,12,0.25)', color:'#EA580C', padding:'8px 16px', borderRadius:'8px', fontSize:'13px', fontWeight:500 },
  tabs:          { display:'flex', gap:'4px', marginBottom:'20px', background:'var(--surface)', borderRadius:'10px', padding:'4px', width:'fit-content', border:'1px solid var(--border)' },
  tab:           { padding:'7px 14px', borderRadius:'7px', fontSize:'13px', fontWeight:500, cursor:'pointer', color:'var(--text2)', border:'none', background:'none', fontFamily:'Inter, sans-serif', display:'flex', alignItems:'center', gap:'6px' },
  tabActive:     { background:'var(--border)', color:'var(--text)', border:'1px solid var(--border)' },
  tabCount:      { background:'var(--border)', color:'var(--text2)', fontSize:'11px', fontWeight:600, padding:'1px 6px', borderRadius:'10px' },
  tabCountActive:{ background:'var(--accent)', color:'white' },
  tableWrap:     { background:'var(--surface)', border:'1px solid var(--border)', borderRadius:'var(--radius)', overflow:'hidden' },
  loader:        { padding:'48px', textAlign:'center', color:'var(--text2)' },
  empty:         { padding:'64px', textAlign:'center', color:'var(--text2)' },
  table:         { width:'100%', borderCollapse:'collapse' },
  th:            { padding:'12px 16px', textAlign:'left', fontSize:'11px', textTransform:'uppercase', letterSpacing:'0.8px', color:'var(--text2)', background:'var(--border)', borderBottom:'1px solid var(--border)', fontWeight:600 },
  td:            { padding:'14px 16px', fontSize:'13px', color:'var(--text)', verticalAlign:'middle' },
  empCell:       { display:'flex', alignItems:'center', gap:'10px' },
  empAvatar:     { width:'34px', height:'34px', borderRadius:'8px', background:'linear-gradient(135deg,var(--accent),#c47c25)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'11px', fontWeight:600, color:'white', flexShrink:0 },
  typeBadge:     { fontSize:'11px', padding:'3px 10px', borderRadius:'6px', fontWeight:500 },
  statusBadge:   { fontSize:'10px', fontWeight:600, padding:'3px 10px', borderRadius:'20px', letterSpacing:'0.3px', textTransform:'uppercase' },
  btnView:       { padding:'5px 14px', borderRadius:'6px', fontSize:'12px', fontWeight:500, cursor:'pointer', border:'1px solid var(--border2)', background:'var(--border)', color:'var(--text)', fontFamily:'Inter, sans-serif' },
  btnApprove:    { padding:'9px 18px', borderRadius:'8px', fontSize:'13px', fontWeight:600, cursor:'pointer', border:'none', background:'var(--green)', color:'white', fontFamily:'Inter, sans-serif', boxShadow:'0 4px 16px rgba(34,197,94,0.3)' },
  btnReject:     { padding:'9px 18px', borderRadius:'8px', fontSize:'13px', fontWeight:600, cursor:'pointer', border:'none', background:'var(--accent)', color:'white', fontFamily:'Inter, sans-serif', boxShadow:'0 4px 16px rgba(255,45,32,0.3)' },

  // Modale
  overlay:       { position:'fixed', inset:0, background:'rgba(0,0,0,0.7)', backdropFilter:'blur(4px)', display:'flex', alignItems:'center', justifyContent:'center', zIndex:1000, padding:'20px' },
  modal:         { background:'var(--bg2)', border:'1px solid var(--border)', borderRadius:'16px', width:'100%', maxWidth:'580px', maxHeight:'85vh', overflowY:'auto', boxShadow:'0 24px 64px rgba(0,0,0,0.6)' },
  modalHeader:   { display:'flex', alignItems:'flex-start', justifyContent:'space-between', padding:'20px 24px', borderBottom:'1px solid var(--border)', position:'sticky', top:0, background:'var(--bg2)', zIndex:1 },
  modalTitle:    { fontFamily:'Instrument Serif, serif', fontSize:'20px', fontWeight:400, color:'var(--text)', marginTop:'6px' },
  btnClose:      { width:'32px', height:'32px', borderRadius:'8px', border:'1px solid var(--border)', background:'var(--border)', cursor:'pointer', fontSize:'14px', color:'var(--text2)', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 },
  modalBody:     { padding:'20px 24px', display:'flex', flexDirection:'column', gap:'20px' },
  section:       { display:'flex', flexDirection:'column', gap:'12px' },
  sectionTitle:  { fontSize:'12px', fontWeight:700, color:'var(--text2)', textTransform:'uppercase', letterSpacing:'0.8px' },
  infoGrid:      { display:'grid', gridTemplateColumns:'1fr 1fr', gap:'12px 24px', background:'var(--surface)', padding:'16px', borderRadius:'10px', border:'1px solid var(--border)' },
  commentBox:    { background:'rgba(59,130,246,0.08)', padding:'12px 16px', borderRadius:'8px', borderLeft:'3px solid var(--blue)', marginBottom:'8px' },
  commentLabel:  { fontSize:'11px', fontWeight:600, color:'var(--text2)', marginBottom:'4px' },
  commentText:   { fontSize:'13px', color:'var(--text)' },
  commentInput:  { width:'100%', padding:'10px 14px', borderRadius:'8px', border:'1px solid var(--border)', background:'var(--surface)', fontSize:'13px', fontFamily:'Inter, sans-serif', color:'var(--text)', outline:'none', resize:'vertical', boxSizing:'border-box' },
  actionBtns:    { display:'flex', gap:'10px', marginTop:'4px' },
}
