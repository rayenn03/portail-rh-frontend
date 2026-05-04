import { useState, useEffect, useRef } from 'react'   // ← useEffect ajouté pour amélioration 1
import Layout from '../components/Layout'
import { useAuth } from '../context/AuthContext'
import api from '../api/axios'

export default function Profil() {
  const { user, login, refreshUser } = useAuth()
  const fileInputRef = useRef(null)
  const [uploadingPhoto, setUploadingPhoto] = useState(false)

  // ─── État formulaire infos ───────────────────────────────────────────────
  const [infoForm, setInfoForm] = useState({
    nom:         user?.nom         || '',
    prenom:      user?.prenom      || '',
    email:       user?.email       || '',
    telephone:   user?.telephone   || '',
    departement: user?.departement || '',
    poste:       user?.poste       || '',
  })

  // ─── État formulaire mot de passe ────────────────────────────────────────
  const [pwdForm, setPwdForm] = useState({
    current_password:      '',   // ← AMÉLIORATION 2 : ancien mot de passe
    password:              '',
    password_confirmation: '',
  })

  // ─── Messages succès / erreur ────────────────────────────────────────────
  const [infoMsg,  setInfoMsg]  = useState(null)
  const [pwdMsg,   setPwdMsg]   = useState(null)
  const [infoErr,  setInfoErr]  = useState(null)
  const [pwdErr,   setPwdErr]   = useState(null)

  // ─── États de chargement ─────────────────────────────────────────────────
  const [savingInfo, setSavingInfo] = useState(false)
  const [savingPwd,  setSavingPwd]  = useState(false)

  // ─── AMÉLIORATION 3 : champ actuellement en focus ────────────────────────
  // On retient le nom du champ qui a le focus pour changer sa bordure en rouge
  const [focusedField, setFocusedField] = useState(null)

  // ─── AMÉLIORATION 5 : détecter les modifications non sauvegardées ────────
  // isDirty = true dès que l'utilisateur modifie un champ sans sauvegarder
  const [isDirty, setIsDirty] = useState(false)

  // ─── AMÉLIORATION 1 : auto-disparition des messages après 3 secondes ─────
  // useEffect surveille la variable. Quand elle change (devient non-null),
  // on programme sa suppression 3 secondes plus tard.
  // "return () => clearTimeout(t)" annule le timer si le message change avant 3s.
  useEffect(() => {
    if (!infoMsg) return
    const t = setTimeout(() => setInfoMsg(null), 3000)
    return () => clearTimeout(t)
  }, [infoMsg])

  useEffect(() => {
    if (!pwdMsg) return
    const t = setTimeout(() => setPwdMsg(null), 3000)
    return () => clearTimeout(t)
  }, [pwdMsg])

  useEffect(() => {
    if (!infoErr) return
    const t = setTimeout(() => setInfoErr(null), 4000)
    return () => clearTimeout(t)
  }, [infoErr])

  useEffect(() => {
    if (!pwdErr) return
    const t = setTimeout(() => setPwdErr(null), 4000)
    return () => clearTimeout(t)
  }, [pwdErr])

  // ─── Helpers ─────────────────────────────────────────────────────────────
  const roleLabel = { employe:'Employé', chef:'Chef Hiérarchique', admin:'Administrateur RH' }
  const roleColor = {
    employe: { background:'rgba(59,130,246,0.15)', color:'#60A5FA', border:'1px solid rgba(59,130,246,0.25)' },
    chef:    { background:'rgba(147,51,234,0.15)', color:'#C084FC', border:'1px solid rgba(147,51,234,0.25)' },
    admin:   { background:'rgba(34,197,94,0.15)',  color:'#22C55E', border:'1px solid rgba(34,197,94,0.25)' },
  }
  const initials = `${user?.prenom?.[0] || ''}${user?.nom?.[0] || ''}`.toUpperCase()

  // ─── Fonction helper : style d'un input selon focus et disabled ───────────
  // focusedField === name  → bordure rouge
  // disabled               → fond grisé
  const inputStyle = (name, disabled = false) => ({
    ...s.input,
    border: focusedField === name
      ? '1px solid var(--accent)'
      : '1px solid var(--border)',
    background: disabled ? 'var(--surface)' : 'var(--surface)',
    cursor: disabled ? 'not-allowed' : 'text',
    opacity: disabled ? 0.7 : 1,
    boxShadow: focusedField === name ? '0 0 0 3px rgba(255,45,32,0.10)' : 'none',
  })

  // ─── AMÉLIORATION 5 : mettre à jour un champ info + marquer comme modifié ─
  const updateInfo = (field, value) => {
    setInfoForm(prev => ({ ...prev, [field]: value }))
    setIsDirty(true)   // l'utilisateur a modifié quelque chose → non sauvegardé
  }

  // ─── Upload / suppression photo de profil ────────────────────────────────
  const handlePhotoChange = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 2 * 1024 * 1024) {
      setInfoErr('La photo doit faire moins de 2 Mo.')
      e.target.value = ''
      return
    }
    setUploadingPhoto(true)
    setInfoMsg(null); setInfoErr(null)
    try {
      const fd = new FormData()
      fd.append('photo', file)
      await api.post(`/users/${user.id}/photo`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      await refreshUser()
      setInfoMsg('Photo de profil mise à jour.')
    } catch (err) {
      setInfoErr(err.response?.data?.message || 'Erreur lors de l\'upload.')
    } finally {
      setUploadingPhoto(false)
      e.target.value = ''
    }
  }

  const handlePhotoDelete = async () => {
    if (!window.confirm('Supprimer votre photo de profil ?')) return
    setInfoMsg(null); setInfoErr(null)
    try {
      await api.delete(`/users/${user.id}/photo`)
      await refreshUser()
      setInfoMsg('Photo supprimée.')
    } catch (err) {
      setInfoErr(err.response?.data?.message || 'Erreur lors de la suppression.')
    }
  }

  // ─── Sauvegarder les infos personnelles ──────────────────────────────────
  const handleSaveInfo = async (e) => {
    e.preventDefault()
    setInfoMsg(null); setInfoErr(null)
    setSavingInfo(true)
    try {
      const res = await api.put(`/users/${user.id}`, infoForm)
      setInfoMsg('Informations mises à jour avec succès.')
      setIsDirty(false)   // sauvegardé → plus de modification en attente
      const token = localStorage.getItem('token')
      login(res.data.user, token)
    } catch (err) {
      setInfoErr(err.response?.data?.message || 'Erreur lors de la mise à jour.')
    } finally {
      setSavingInfo(false)
    }
  }

  // ─── Changer le mot de passe ──────────────────────────────────────────────
  const handleSavePwd = async (e) => {
    e.preventDefault()
    setPwdMsg(null); setPwdErr(null)
    if (!pwdForm.current_password) {
      setPwdErr('Veuillez saisir votre mot de passe actuel.')
      return
    }
    if (pwdForm.password !== pwdForm.password_confirmation) {
      setPwdErr('Les mots de passe ne correspondent pas.')
      return
    }
    if (pwdForm.password.length < 8) {
      setPwdErr('Le mot de passe doit contenir au moins 8 caractères.')
      return
    }
    setSavingPwd(true)
    try {
      await api.put(`/users/${user.id}`, {
        current_password: pwdForm.current_password,
        password:         pwdForm.password,
      })
      setPwdMsg('Mot de passe modifié avec succès.')
      setPwdForm({ current_password: '', password: '', password_confirmation: '' })
    } catch (err) {
      setPwdErr(err.response?.data?.message || 'Erreur lors du changement de mot de passe.')
    } finally {
      setSavingPwd(false)
    }
  }

  return (
    <Layout title="Mon Profil">

      {/* ── Hero Header (gradient) ── */}
      <div style={s.heroHeader}>
        <div>
          <h2 style={s.heroTitle}>Mon Profil</h2>
          <p style={s.heroSub}>Gérez vos informations personnelles, votre sécurité et téléchargez votre badge ArabSoft</p>
        </div>
        <div style={s.heroIcon}>👤</div>
      </div>

      {/* ══════════════════════════════════════
          CARTE AVATAR + INFOS SYNTHÈSE
      ══════════════════════════════════════ */}
      <div style={{ marginBottom:'24px' }}>
        <div className="card-hover" style={s.avatarCard}>
          <div style={s.avatarHeader}>
            <div style={{ ...s.avatarCircle, position: 'relative' }}>
              {user?.photo_url
                ? <img src={user.photo_url} alt={initials} style={s.avatarImg} />
                : initials}
              <div
                style={s.avatarOverlay}
                onClick={() => !uploadingPhoto && fileInputRef.current?.click()}
                title="Changer la photo"
              >
                {uploadingPhoto ? '…' : '📷'}
              </div>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              style={{ display: 'none' }}
              onChange={handlePhotoChange}
            />
            <div style={{ flex:1, minWidth:0 }}>
              <div style={s.avatarName}>{user?.prenom} {user?.nom}</div>
              <div style={s.avatarEmail}>{user?.email}</div>
              <span style={{ ...s.roleBadge, ...(roleColor[user?.role] || {}) }}>
                {roleLabel[user?.role] || user?.role}
              </span>
            </div>
          </div>

          <div style={s.avatarMetaGrid}>
            <div style={s.avatarMetaItem}>
              <div style={s.avatarMetaLabel}>Département</div>
              <div style={s.avatarMetaValue}>{user?.departement || '—'}</div>
            </div>
            <div style={s.avatarMetaItem}>
              <div style={s.avatarMetaLabel}>Poste</div>
              <div style={s.avatarMetaValue}>{user?.poste || '—'}</div>
            </div>
            <div style={s.avatarMetaItem}>
              <div style={s.avatarMetaLabel}>Téléphone</div>
              <div style={s.avatarMetaValue}>{user?.telephone || '—'}</div>
            </div>
            <div style={s.avatarMetaItem}>
              <div style={s.avatarMetaLabel}>Chef hiérarchique</div>
              <div style={s.avatarMetaValue}>
                {user?.chef ? `${user.chef.prenom} ${user.chef.nom}` : '—'}
              </div>
            </div>
          </div>

          {user?.photo_url && (
            <button onClick={handlePhotoDelete} style={s.deletePhotoBtn}>
              🗑 Supprimer la photo de profil
            </button>
          )}
        </div>
      </div>

      <div style={s.grid}>

        {/* ══════════════════════════════════════
            CARTE 1 — Informations personnelles
        ══════════════════════════════════════ */}
        <div className="card-hover" style={s.card}>
          <div style={s.cardHeader}>
            <div style={s.cardIcon}>👤</div>
            <div>
              <div style={s.cardTitle}>Informations personnelles</div>
              <div style={s.cardSub}>Modifiez vos coordonnées</div>
            </div>
          </div>

          {/* Messages — disparaissent automatiquement grâce aux useEffect ci-dessus */}
          {infoMsg && <div style={s.alertSuccess}>{infoMsg}</div>}
          {infoErr && <div style={s.alertError}>{infoErr}</div>}

          {/* AMÉLIORATION 4 : disabled={savingInfo} sur tous les inputs */}
          <form onSubmit={handleSaveInfo}>
            <div style={s.row}>
              <div style={s.field}>
                <label style={s.label}>Prénom</label>
                <input
                  style={inputStyle('prenom', savingInfo)}
                  value={infoForm.prenom}
                  onChange={e => updateInfo('prenom', e.target.value)}
                  onFocus={() => setFocusedField('prenom')}
                  onBlur={() => setFocusedField(null)}
                  disabled={savingInfo}
                  required
                />
              </div>
              <div style={s.field}>
                <label style={s.label}>Nom</label>
                <input
                  style={inputStyle('nom', savingInfo)}
                  value={infoForm.nom}
                  onChange={e => updateInfo('nom', e.target.value)}
                  onFocus={() => setFocusedField('nom')}
                  onBlur={() => setFocusedField(null)}
                  disabled={savingInfo}
                  required
                />
              </div>
            </div>

            <div style={s.field}>
              <label style={s.label}>Email</label>
              <input
                style={inputStyle('email', savingInfo)}
                type="email"
                value={infoForm.email}
                onChange={e => updateInfo('email', e.target.value)}
                onFocus={() => setFocusedField('email')}
                onBlur={() => setFocusedField(null)}
                disabled={savingInfo}
                required
              />
            </div>

            <div style={s.field}>
              <label style={s.label}>Téléphone</label>
              <input
                style={inputStyle('telephone', savingInfo)}
                value={infoForm.telephone}
                onChange={e => updateInfo('telephone', e.target.value)}
                onFocus={() => setFocusedField('telephone')}
                onBlur={() => setFocusedField(null)}
                disabled={savingInfo}
                placeholder="+216 XX XXX XXX"
              />
            </div>

            <div style={s.row}>
              <div style={s.field}>
                <label style={s.label}>Département</label>
                <input
                  style={inputStyle('departement', savingInfo)}
                  value={infoForm.departement}
                  onChange={e => updateInfo('departement', e.target.value)}
                  onFocus={() => setFocusedField('departement')}
                  onBlur={() => setFocusedField(null)}
                  disabled={savingInfo}
                />
              </div>
              <div style={s.field}>
                <label style={s.label}>Poste</label>
                <input
                  style={inputStyle('poste', savingInfo)}
                  value={infoForm.poste}
                  onChange={e => updateInfo('poste', e.target.value)}
                  onFocus={() => setFocusedField('poste')}
                  onBlur={() => setFocusedField(null)}
                  disabled={savingInfo}
                />
              </div>
            </div>

            {/* Rôle — toujours désactivé (lecture seule) */}
            <div style={s.field}>
              <label style={s.label}>Rôle</label>
              <input
                style={inputStyle('role', true)}
                value={roleLabel[user?.role] || user?.role}
                readOnly
              />
            </div>

            <div style={s.cardFooter}>
              {/* AMÉLIORATION 5 : bouton change de texte/couleur selon isDirty */}
              <button
                type="submit"
                className="btn-hover"
                style={{
                  ...s.btnSave,
                  background: isDirty ? '#EA580C' : 'var(--accent)',  // orange si non sauvegardé
                }}
                disabled={savingInfo}
              >
                {savingInfo
                  ? 'Enregistrement...'
                  : isDirty
                  ? '● Sauvegarder les modifications'   // point orange = non sauvegardé
                  : '✓ À jour'}
              </button>
            </div>
          </form>
        </div>

        {/* ══════════════════════════════════════
            CARTE 2 — Sécurité / mot de passe
        ══════════════════════════════════════ */}
        <div className="card-hover" style={s.card}>
          <div style={s.cardHeader}>
            <div style={s.cardIcon}>🔒</div>
            <div>
              <div style={s.cardTitle}>Sécurité</div>
              <div style={s.cardSub}>Changez votre mot de passe</div>
            </div>
          </div>

          {pwdMsg && <div style={s.alertSuccess}>{pwdMsg}</div>}
          {pwdErr && <div style={s.alertError}>{pwdErr}</div>}

          <form onSubmit={handleSavePwd}>

            {/* AMÉLIORATION 2 : champ mot de passe actuel */}
            <div style={s.field}>
              <label style={s.label}>Mot de passe actuel</label>
              <input
                style={inputStyle('current_password', savingPwd)}
                type="password"
                value={pwdForm.current_password}
                onChange={e => setPwdForm({...pwdForm, current_password: e.target.value})}
                onFocus={() => setFocusedField('current_password')}
                onBlur={() => setFocusedField(null)}
                disabled={savingPwd}
                placeholder="Votre mot de passe actuel"
                required
              />
            </div>

            <div style={s.field}>
              <label style={s.label}>Nouveau mot de passe</label>
              <input
                style={inputStyle('password', savingPwd)}
                type="password"
                value={pwdForm.password}
                onChange={e => setPwdForm({...pwdForm, password: e.target.value})}
                onFocus={() => setFocusedField('password')}
                onBlur={() => setFocusedField(null)}
                disabled={savingPwd}
                placeholder="Minimum 8 caractères"
                required
              />
            </div>

            <div style={s.field}>
              <label style={s.label}>Confirmer le mot de passe</label>
              <input
                style={inputStyle('password_confirmation', savingPwd)}
                type="password"
                value={pwdForm.password_confirmation}
                onChange={e => setPwdForm({...pwdForm, password_confirmation: e.target.value})}
                onFocus={() => setFocusedField('password_confirmation')}
                onBlur={() => setFocusedField(null)}
                disabled={savingPwd}
                placeholder="Répétez le mot de passe"
                required
              />
            </div>

            {/* Indicateurs visuels */}
            <div style={s.pwdHints}>
              <div style={s.hint(pwdForm.password.length >= 8)}>
                {pwdForm.password.length >= 8 ? '✓' : '○'} Au moins 8 caractères
              </div>
              <div style={s.hint(pwdForm.password && pwdForm.password === pwdForm.password_confirmation)}>
                {pwdForm.password && pwdForm.password === pwdForm.password_confirmation ? '✓' : '○'} Les mots de passe correspondent
              </div>
            </div>

            <div style={s.cardFooter}>
              <button type="submit" className="btn-hover" style={s.btnSave} disabled={savingPwd}>
                {savingPwd ? 'Modification...' : 'Modifier le mot de passe'}
              </button>
            </div>
          </form>
        </div>

      </div>
    </Layout>
  )
}

// ── STYLES ──────────────────────────────────────────────────────────────────
const s = {
  // ═══ HERO HEADER (bandeau gradient) ═══
  heroHeader: {
    padding:'28px 36px', borderRadius:'var(--radius-lg)',
    background:'linear-gradient(135deg, var(--accent) 0%, #c47c25 100%)',
    color:'white', marginBottom:'24px',
    boxShadow:'0 10px 30px rgba(255,45,32,0.20)',
    display:'flex', alignItems:'center', justifyContent:'space-between',
  },
  heroTitle:  { fontFamily:'Instrument Serif, serif', fontSize:'30px', fontWeight:400, margin:0, letterSpacing:'-0.5px' },
  heroSub:    { fontSize:'14px', opacity:0.92, marginTop:'6px', maxWidth:'560px' },
  heroIcon:   { fontSize:'56px', opacity:0.85, filter:'drop-shadow(0 4px 12px rgba(0,0,0,0.2))' },

  // ═══ CARTE AVATAR + MÉTADONNÉES ═══
  avatarCard:    { background:'var(--white)', border:'1px solid var(--border)', borderRadius:'16px', padding:'24px 28px', display:'flex', flexDirection:'column', gap:'20px', boxShadow:'var(--shadow)' },
  avatarHeader:  { display:'flex', alignItems:'center', gap:'20px' },
  avatarCircle:  { width:'72px', height:'72px', borderRadius:'18px', background:'linear-gradient(135deg, var(--accent), #c47c25)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'24px', fontWeight:700, color:'white', flexShrink:0, overflow:'hidden', boxShadow:'0 6px 20px rgba(255,45,32,0.25)' },
  avatarImg:     { width:'100%', height:'100%', borderRadius:'18px', objectFit:'cover' },
  avatarOverlay: { position:'absolute', bottom:-4, right:-4, width:26, height:26, borderRadius:'50%', background:'var(--accent)', color:'#fff', display:'flex', alignItems:'center', justifyContent:'center', cursor:'pointer', fontSize:13, border:'2px solid #fff', boxShadow:'0 4px 12px rgba(0,0,0,0.15)' },
  avatarName:    { fontSize:'19px', fontWeight:700, color:'var(--text)', marginBottom:'2px' },
  avatarEmail:   { fontSize:'13px', color:'var(--text2)', marginBottom:'8px' },
  roleBadge:     { fontSize:'11px', fontWeight:600, padding:'4px 10px', borderRadius:'20px', letterSpacing:'0.3px', textTransform:'uppercase', display:'inline-block' },
  avatarMetaGrid:{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'14px', paddingTop:'18px', borderTop:'1px solid var(--border)' },
  avatarMetaItem:{ display:'flex', flexDirection:'column', gap:'4px' },
  avatarMetaLabel:{ fontSize:'10px', color:'var(--text3)', textTransform:'uppercase', letterSpacing:'0.6px', fontWeight:600 },
  avatarMetaValue:{ fontSize:'13px', color:'var(--text)', fontWeight:500 },
  deletePhotoBtn:{ alignSelf:'flex-start', fontSize:'12px', color:'var(--text2)', background:'var(--surface)', border:'1px solid var(--border)', cursor:'pointer', padding:'6px 12px', borderRadius:'6px', fontFamily:'Inter, sans-serif', transition:'all 0.15s' },

  // ═══ GRID DES DEUX FORMULAIRES ═══
  grid:         { display:'grid', gridTemplateColumns:'1fr 1fr', gap:'20px' },

  card:         { background:'var(--white)', border:'1px solid var(--border)', borderRadius:'16px', padding:'28px', boxShadow:'var(--shadow)' },
  cardHeader:   { display:'flex', alignItems:'center', gap:'12px', marginBottom:'22px', paddingBottom:'16px', borderBottom:'1px solid var(--border)' },
  cardIcon:     { fontSize:'24px', width:'44px', height:'44px', borderRadius:'10px', background:'var(--accent-light)', display:'flex', alignItems:'center', justifyContent:'center' },
  cardTitle:    { fontSize:'16px', fontWeight:700, color:'var(--text)' },
  cardSub:      { fontSize:'12px', color:'var(--text2)', marginTop:'2px' },
  cardFooter:   { marginTop:'22px', paddingTop:'18px', borderTop:'1px solid var(--border)' },

  row:          { display:'grid', gridTemplateColumns:'1fr 1fr', gap:'12px' },
  field:        { marginBottom:'16px' },
  label:        { display:'block', fontSize:'11px', fontWeight:600, color:'var(--text3)', marginBottom:'7px', textTransform:'uppercase', letterSpacing:'0.5px' },

  input: {
    width:'100%', padding:'11px 14px', borderRadius:'10px',
    fontSize:'13.5px', color:'var(--text)', fontFamily:'Inter, sans-serif',
    outline:'none', boxSizing:'border-box',
    transition: 'border-color 0.15s ease, box-shadow 0.15s ease',
  },

  btnSave:      { padding:'11px 22px', color:'white', border:'none', borderRadius:'10px', fontSize:'13px', fontWeight:600, cursor:'pointer', fontFamily:'Inter, sans-serif', transition:'all 0.2s', background:'var(--accent)', boxShadow:'0 4px 16px rgba(255,45,32,0.25)' },

  alertSuccess: { background:'rgba(34,197,94,0.10)', border:'1px solid rgba(34,197,94,0.25)', color:'#15803D', padding:'11px 14px', borderRadius:'10px', fontSize:'13px', marginBottom:'16px', fontWeight:500 },
  alertError:   { background:'rgba(255,45,32,0.08)', border:'1px solid rgba(255,45,32,0.22)', color:'#B91C1C', padding:'11px 14px', borderRadius:'10px', fontSize:'13px', marginBottom:'16px', fontWeight:500 },

  pwdHints:     { marginTop:'6px', marginBottom:'12px', display:'flex', flexDirection:'column', gap:'6px', padding:'12px 14px', background:'var(--surface)', borderRadius:'8px', border:'1px solid var(--border)' },
  hint: (ok) => ({ fontSize:'12px', color: ok ? '#15803D' : 'var(--text3)', fontWeight: ok ? 600 : 400 }),
}
