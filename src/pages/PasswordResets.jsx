import { useEffect, useState } from 'react'
import Layout from '../components/Layout'
import { useAuth } from '../context/AuthContext'
import api from '../api/axios'

export default function PasswordResets() {
  const { user } = useAuth()
  const [items, setItems]               = useState([])
  const [loading, setLoading]           = useState(true)
  const [tab, setTab]                   = useState('all')
  const [selected, setSelected]         = useState(null)
  const [actionLoading, setActionLoading] = useState(false)
  const [toast, setToast]               = useState(null)
  const showToast = (msg, type = 'success') => { setToast({ msg, type }); setTimeout(() => setToast(null), 3500) }

  const fetchData = () => {
    setLoading(true)
    api.get('/password-resets')
      .then(res => setItems(res.data))
      .catch(() => setItems([]))
      .finally(() => setLoading(false))
  }

  useEffect(() => { fetchData() }, [])

  const filtered = items.filter(d => {
    if (tab === 'all')      return true
    if (tab === 'pending')  return d.statut === 'en_attente'
    if (tab === 'approved') return d.statut === 'approuvee'
    if (tab === 'rejected') return d.statut === 'refusee'
    if (tab === 'used')     return d.statut === 'utilisee'
    return true
  })

  const handleAction = async (id, action) => {
    setActionLoading(true)
    try {
      await api.put(`/password-resets/${id}/${action}`)
      setSelected(null)
      fetchData()
      showToast(action === 'approve' ? 'Demande approuvée. Email envoyé.' : 'Demande refusée.')
    } catch (err) {
      showToast(err.response?.data?.message || 'Erreur lors de la mise à jour.', 'error')
    } finally {
      setActionLoading(false)
    }
  }

  return (
    <Layout title="Réinitialisations de mot de passe">

      {/* ── Header ── */}
      <div style={styles.pageHeader}>
        <div>
          <h2 style={styles.pageTitle}>Demandes de réinitialisation</h2>
          <p style={styles.pageSub}>Validez ou refusez les demandes de mot de passe oublié</p>
        </div>
        <div style={styles.countBadge}>
          {items.filter(d => d.statut === 'en_attente').length} en attente
        </div>
      </div>

      {/* ── Tabs ── */}
      <div style={styles.tabs}>
        {[
          { key:'all',      label:'Toutes',     count: items.length },
          { key:'pending',  label:'En attente', count: items.filter(d => d.statut === 'en_attente').length },
          { key:'approved', label:'Approuvées', count: items.filter(d => d.statut === 'approuvee').length },
          { key:'rejected', label:'Refusées',   count: items.filter(d => d.statut === 'refusee').length },
          { key:'used',     label:'Utilisées',  count: items.filter(d => d.statut === 'utilisee').length },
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
            <div style={{fontSize:'40px',marginBottom:'12px'}}>🔑</div>
            <div style={{fontWeight:500,color:'var(--text)'}}>Aucune demande trouvée</div>
          </div>
        ) : (
          <table style={styles.table}>
            <thead>
              <tr>
                {['Employé','Email','Date demande','Expire le','Statut','Actions'].map(h => (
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
                        {d.user?.prenom?.[0]}{d.user?.nom?.[0]}
                      </div>
                      <div>
                        <div style={{fontSize:'13px',fontWeight:500,color:'var(--text)'}}>
                          {d.user?.prenom} {d.user?.nom}
                        </div>
                        <div style={{fontSize:'11px',color:'var(--text2)'}}>
                          {d.user?.departement || 'N/A'}
                        </div>
                      </div>
                    </div>
                  </td>

                  {/* Email */}
                  <td style={styles.td}>
                    <div style={{fontSize:'13px',color:'var(--text)'}}>{d.email}</div>
                  </td>

                  {/* Date demande */}
                  <td style={styles.td}>
                    <div style={{fontSize:'13px',color:'var(--text2)'}}>
                      {new Date(d.created_at).toLocaleString('fr-FR')}
                    </div>
                  </td>

                  {/* Expire le */}
                  <td style={styles.td}>
                    <div style={{fontSize:'13px',color:'var(--text2)'}}>
                      {d.expires_at ? new Date(d.expires_at).toLocaleString('fr-FR') : '—'}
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
                    <button onClick={() => setSelected(d)} style={styles.btnView}>
                      👁 Voir
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Toast */}
      {toast && (
        <div className="toast-enter" style={{position:'fixed',bottom:'24px',right:'24px',zIndex:9999,background:toast.type==='error'?'rgba(255,45,32,0.15)':'rgba(34,197,94,0.15)',border:`1px solid ${toast.type==='error'?'rgba(255,45,32,0.35)':'rgba(34,197,94,0.35)'}`,color:toast.type==='error'?'#FF6B63':'#22C55E',padding:'12px 20px',borderRadius:'10px',fontSize:'13px',fontWeight:500,backdropFilter:'blur(20px)',boxShadow:'0 8px 32px rgba(0,0,0,0.4)'}}>
          {toast.type==='error'?'⚠️':'✅'} {toast.msg}
        </div>
      )}

      {/* Modale détails */}
      {selected && (
        <div style={styles.overlay} onClick={() => setSelected(null)}>
          <div className="modal-enter" style={styles.modal} onClick={e => e.stopPropagation()}>

            <div style={styles.modalHeader}>
              <div>
                <span style={{...styles.statusBadge, ...statusStyle[selected.statut]}}>
                  {statusLabel[selected.statut] || selected.statut}
                </span>
                <h3 style={styles.modalTitle}>Demande de réinitialisation #{selected.id}</h3>
              </div>
              <button onClick={() => setSelected(null)} style={styles.btnClose}>✕</button>
            </div>

            <div style={styles.modalBody}>

              <div style={styles.section}>
                <div style={styles.sectionTitle}>👤 Utilisateur</div>
                <div style={styles.infoGrid}>
                  <InfoRow label="Nom complet" value={`${selected.user?.prenom || ''} ${selected.user?.nom || ''}`} />
                  <InfoRow label="Email"       value={selected.email} />
                  <InfoRow label="Département" value={selected.user?.departement || '—'} />
                  <InfoRow label="Poste"       value={selected.user?.poste || '—'} />
                  <InfoRow label="Téléphone"   value={selected.user?.telephone || '—'} />
                  <InfoRow label="Rôle"        value={selected.user?.role || '—'} />
                </div>
              </div>

              <div style={styles.section}>
                <div style={styles.sectionTitle}>📋 Détails de la demande</div>
                <div style={styles.infoGrid}>
                  <InfoRow label="Statut"      value={statusLabel[selected.statut] || selected.statut} />
                  <InfoRow label="Soumise le"  value={new Date(selected.created_at).toLocaleString('fr-FR')} />
                  {selected.expires_at && (
                    <InfoRow label="Expire le" value={new Date(selected.expires_at).toLocaleString('fr-FR')} />
                  )}
                </div>
              </div>

              {/* Action zone */}
              {selected.statut === 'en_attente' && user?.role === 'admin' && (
                <div style={styles.section}>
                  <div style={styles.sectionTitle}>✏️ Votre décision</div>
                  <div style={{fontSize:'12px',color:'var(--text2)',lineHeight:1.6,marginBottom:'4px'}}>
                    En approuvant, un email contenant un lien sécurisé (valable 15 minutes) sera envoyé à <strong style={{color:'var(--accent)'}}>{selected.email}</strong>.
                  </div>
                  <div style={styles.actionBtns}>
                    <button
                      onClick={() => handleAction(selected.id, 'approve')}
                      className="btn-hover"
                      style={styles.btnApprove}
                      disabled={actionLoading}
                    >
                      ✓ Approuver et envoyer l'email
                    </button>
                    <button
                      onClick={() => handleAction(selected.id, 'reject')}
                      className="btn-hover"
                      style={styles.btnReject}
                      disabled={actionLoading}
                    >
                      ✗ Refuser
                    </button>
                  </div>
                </div>
              )}

              {selected.statut !== 'en_attente' && (
                <div style={{...styles.commentBox, borderLeftColor: selected.statut === 'refusee' ? '#FF6B63' : '#22C55E'}}>
                  <div style={styles.commentLabel}>Statut</div>
                  <div style={styles.commentText}>
                    {selected.statut === 'approuvee' && '✅ Demande approuvée — l\'email a été envoyé.'}
                    {selected.statut === 'refusee'   && '❌ Demande refusée par l\'administrateur.'}
                    {selected.statut === 'utilisee'  && '🔒 Lien utilisé — le mot de passe a été réinitialisé.'}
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

function InfoRow({ label, value }) {
  return (
    <div style={{ display:'flex', flexDirection:'column', gap:'2px' }}>
      <span style={{ fontSize:'11px', color:'var(--text3)', textTransform:'uppercase', letterSpacing:'0.5px', fontWeight:600 }}>{label}</span>
      <span style={{ fontSize:'13px', color:'var(--text)', fontWeight:500 }}>{value}</span>
    </div>
  )
}

const statusLabel = {
  en_attente: 'En attente',
  approuvee:  'Approuvée',
  refusee:    'Refusée',
  utilisee:   'Utilisée',
}
const statusStyle = {
  en_attente: { background:'rgba(234,88,12,0.15)', color:'#EA580C', border:'1px solid rgba(234,88,12,0.25)' },
  approuvee:  { background:'rgba(59,130,246,0.15)', color:'#60A5FA', border:'1px solid rgba(59,130,246,0.25)' },
  refusee:    { background:'rgba(255,45,32,0.15)', color:'#FF6B63', border:'1px solid rgba(255,45,32,0.25)' },
  utilisee:   { background:'rgba(34,197,94,0.15)', color:'#22C55E', border:'1px solid rgba(34,197,94,0.25)' },
}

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
  statusBadge:   { fontSize:'10px', fontWeight:600, padding:'3px 10px', borderRadius:'20px', letterSpacing:'0.3px', textTransform:'uppercase' },
  btnView:       { padding:'5px 14px', borderRadius:'6px', fontSize:'12px', fontWeight:500, cursor:'pointer', border:'1px solid var(--border2)', background:'var(--border)', color:'var(--text)', fontFamily:'Inter, sans-serif' },
  btnApprove:    { padding:'9px 18px', borderRadius:'8px', fontSize:'13px', fontWeight:600, cursor:'pointer', border:'none', background:'var(--green)', color:'white', fontFamily:'Inter, sans-serif', boxShadow:'0 4px 16px rgba(34,197,94,0.3)' },
  btnReject:     { padding:'9px 18px', borderRadius:'8px', fontSize:'13px', fontWeight:600, cursor:'pointer', border:'none', background:'var(--accent)', color:'white', fontFamily:'Inter, sans-serif', boxShadow:'0 4px 16px rgba(255,45,32,0.3)' },

  overlay:       { position:'fixed', inset:0, background:'rgba(0,0,0,0.7)', backdropFilter:'blur(4px)', display:'flex', alignItems:'center', justifyContent:'center', zIndex:1000, padding:'20px' },
  modal:         { background:'var(--bg2)', border:'1px solid var(--border)', borderRadius:'16px', width:'100%', maxWidth:'580px', maxHeight:'85vh', overflowY:'auto', boxShadow:'0 24px 64px rgba(0,0,0,0.6)' },
  modalHeader:   { display:'flex', alignItems:'flex-start', justifyContent:'space-between', padding:'20px 24px', borderBottom:'1px solid var(--border)', position:'sticky', top:0, background:'var(--bg2)', zIndex:1 },
  modalTitle:    { fontFamily:'Instrument Serif, serif', fontSize:'20px', fontWeight:400, color:'var(--text)', marginTop:'6px' },
  btnClose:      { width:'32px', height:'32px', borderRadius:'8px', border:'1px solid var(--border)', background:'var(--border)', cursor:'pointer', fontSize:'14px', color:'var(--text2)', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 },
  modalBody:     { padding:'20px 24px', display:'flex', flexDirection:'column', gap:'20px' },
  section:       { display:'flex', flexDirection:'column', gap:'12px' },
  sectionTitle:  { fontSize:'12px', fontWeight:700, color:'var(--text2)', textTransform:'uppercase', letterSpacing:'0.8px' },
  infoGrid:      { display:'grid', gridTemplateColumns:'1fr 1fr', gap:'12px 24px', background:'var(--surface)', padding:'16px', borderRadius:'10px', border:'1px solid var(--border)' },
  commentBox:    { background:'rgba(59,130,246,0.08)', padding:'12px 16px', borderRadius:'8px', borderLeft:'3px solid var(--blue)' },
  commentLabel:  { fontSize:'11px', fontWeight:600, color:'var(--text2)', marginBottom:'4px' },
  commentText:   { fontSize:'13px', color:'var(--text)' },
  actionBtns:    { display:'flex', gap:'10px', marginTop:'4px' },
}
