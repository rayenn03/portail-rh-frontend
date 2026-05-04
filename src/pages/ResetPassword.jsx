import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import api from '../api/axios'

export default function ResetPassword() {
  const [params] = useSearchParams()
  const token = params.get('token') || ''
  const email = params.get('email') || ''

  const [validating, setValidating] = useState(true)
  const [tokenValid, setTokenValid] = useState(false)
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [showPwd, setShowPwd] = useState(false)
  const [showPwdConfirm, setShowPwdConfirm] = useState(false)
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!token || !email) {
      setTokenValid(false)
      setValidating(false)
      return
    }
    api.get('/reset-password/validate', { params: { token, email } })
      .then(res => setTokenValid(!!res.data.valid))
      .catch(() => setTokenValid(false))
      .finally(() => setValidating(false))
  }, [token, email])

  const pwdLongEnough = password.length >= 6
  const pwdMatch = password && password === confirm
  const canSubmit = pwdLongEnough && pwdMatch && !loading

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (!canSubmit) return
    setLoading(true)
    try {
      await api.post('/reset-password', {
        token, email,
        password,
        password_confirmation: confirm,
      })
      setSuccess(true)
    } catch (err) {
      setError(err.response?.data?.message || 'Une erreur est survenue. Réessayez.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <link href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Inter:wght@300;400;500;600&display=swap" rel="stylesheet" />

      <div style={styles.page}>
        {/* LEFT — Branding */}
        <div style={styles.left}>
          <div style={styles.leftInner}>
            <Link to="/" style={styles.logo}>
              <div style={styles.logoMark}>A</div>
              <span style={styles.logoName}>Arab<span style={{color:'var(--accent)'}}>Soft</span></span>
            </Link>

            <div style={styles.leftContent}>
              <div style={styles.leftTag}>Sécurité du compte</div>
              <h2 style={styles.leftTitle}>
                Créez un<br/>
                <em style={{fontStyle:'italic',color:'var(--accent)'}}>nouveau</em> mot de passe
              </h2>
              <p style={styles.leftDesc}>
                Choisissez un mot de passe robuste pour protéger votre compte. Une fois validé, vous pourrez vous reconnecter immédiatement.
              </p>

              <div style={styles.featList}>
                {[
                  { icon:'🔐', text:'Au moins 6 caractères' },
                  { icon:'✓', text:'Mélangez lettres, chiffres et symboles' },
                  { icon:'🚫', text:'Évitez les mots de passe déjà utilisés' },
                  { icon:'⏱', text:'Lien valide 15 minutes seulement' },
                ].map((f, i) => (
                  <div key={i} style={styles.featItem}>
                    <div style={styles.featDot}>{f.icon}</div>
                    <span style={styles.featText}>{f.text}</span>
                  </div>
                ))}
              </div>
            </div>

            <div style={styles.leftFooter}>
              <div style={styles.isoBadge}>✓ Connexion chiffrée TLS</div>
              <span style={{fontSize:'12px',color:'#71717A'}}>© 2026 ArabSoft</span>
            </div>
          </div>
        </div>

        {/* RIGHT — Form */}
        <div style={styles.right}>
          <div style={styles.card}>
            {validating ? (
              <div style={{textAlign:'center',padding:'40px 0',color:'var(--text2)'}}>
                ⏳ Vérification du lien...
              </div>
            ) : !tokenValid ? (
              <>
                <div style={styles.cardHeader}>
                  <h1 style={styles.cardTitle}>Lien invalide</h1>
                  <p style={styles.cardSub}>Ce lien de réinitialisation est invalide ou a expiré.</p>
                </div>
                <div style={{...styles.errorBox,marginBottom:'24px'}}>
                  <span>⚠️</span> Veuillez soumettre une nouvelle demande de réinitialisation.
                </div>
                <div style={styles.backLink}>
                  <Link to="/forgot-password" style={{fontSize:'13px',color:'var(--accent)',textDecoration:'none',fontWeight:500}}>
                    → Nouvelle demande
                  </Link>
                </div>
              </>
            ) : success ? (
              <>
                <div style={styles.successWrap}>
                  <div style={styles.checkCircle}>
                    <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#22C55E" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="20 6 9 17 4 12"/>
                    </svg>
                  </div>
                  <h1 style={{...styles.cardTitle,marginBottom:'12px',textAlign:'center'}}>Mot de passe réinitialisé !</h1>
                  <p style={{...styles.cardSub,textAlign:'center'}}>
                    Votre mot de passe a été modifié avec succès. Vous pouvez maintenant vous reconnecter.
                  </p>
                </div>
                <div style={styles.backLink}>
                  <Link to="/login" style={{...styles.btnSubmit,display:'block',textDecoration:'none',textAlign:'center'}}>
                    Se connecter →
                  </Link>
                </div>
              </>
            ) : (
              <>
                <div style={styles.cardHeader}>
                  <h1 style={styles.cardTitle}>Réinitialiser votre mot de passe</h1>
                  <p style={styles.cardSub}>Entrez un nouveau mot de passe pour votre compte <strong style={{color:'var(--accent)'}}>{email}</strong>.</p>
                </div>

                {error && (
                  <div style={styles.errorBox}>
                    <span>⚠️</span> {error}
                  </div>
                )}

                <form onSubmit={handleSubmit} style={styles.form}>
                  {/* Nouveau mot de passe */}
                  <div style={styles.field}>
                    <label style={styles.label}>Nouveau mot de passe</label>
                    <div style={styles.inputWrap}>
                      <input
                        type={showPwd ? 'text' : 'password'}
                        placeholder="••••••••"
                        value={password}
                        onChange={e => setPassword(e.target.value)}
                        required
                        style={{...styles.input,paddingRight:'42px',width:'100%'}}
                        onFocus={e => e.target.style.borderColor = 'var(--accent)'}
                        onBlur={e => e.target.style.borderColor = 'var(--border)'}
                      />
                      <button type="button" onClick={() => setShowPwd(s => !s)} style={styles.eyeBtn} tabIndex={-1}>
                        {showPwd ? '🙈' : '👁'}
                      </button>
                    </div>
                    <div style={{...styles.hint, color: pwdLongEnough ? '#4ADE80' : 'var(--text2)'}}>
                      {pwdLongEnough ? '✓' : '○'} Au moins 6 caractères
                    </div>
                  </div>

                  {/* Confirmer */}
                  <div style={styles.field}>
                    <label style={styles.label}>Confirmer le mot de passe</label>
                    <div style={styles.inputWrap}>
                      <input
                        type={showPwdConfirm ? 'text' : 'password'}
                        placeholder="••••••••"
                        value={confirm}
                        onChange={e => setConfirm(e.target.value)}
                        required
                        style={{...styles.input,paddingRight:'42px',width:'100%'}}
                        onFocus={e => e.target.style.borderColor = 'var(--accent)'}
                        onBlur={e => e.target.style.borderColor = 'var(--border)'}
                      />
                      <button type="button" onClick={() => setShowPwdConfirm(s => !s)} style={styles.eyeBtn} tabIndex={-1}>
                        {showPwdConfirm ? '🙈' : '👁'}
                      </button>
                    </div>
                    {confirm && (
                      <div style={{...styles.hint, color: pwdMatch ? '#4ADE80' : '#FF6B63'}}>
                        {pwdMatch ? '✓ Les mots de passe correspondent' : '✗ Les mots de passe ne correspondent pas'}
                      </div>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={!canSubmit}
                    style={{...styles.btnSubmit, opacity: canSubmit ? 1 : 0.5, cursor: canSubmit ? 'pointer' : 'not-allowed'}}
                  >
                    {loading ? '⏳ Réinitialisation...' : 'Réinitialiser le mot de passe →'}
                  </button>
                </form>

                <div style={styles.backLink}>
                  <Link to="/login" style={{fontSize:'13px',color:'var(--accent)',textDecoration:'none',fontWeight:500}}>
                    ← Retour à la connexion
                  </Link>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </>
  )
}

const styles = {
  page:{display:'grid',gridTemplateColumns:'1fr 1fr',minHeight:'100vh'},

  left:{background:'var(--bg)',borderRight:'1px solid var(--border)',display:'flex',flexDirection:'column',position:'relative',overflow:'hidden'},
  leftInner:{display:'flex',flexDirection:'column',height:'100%',padding:'40px 48px',position:'relative',zIndex:1},
  logo:{display:'flex',alignItems:'center',gap:'10px',textDecoration:'none'},
  logoMark:{width:'34px',height:'34px',background:'var(--accent)',borderRadius:'8px',display:'flex',alignItems:'center',justifyContent:'center',color:'white',fontWeight:700,fontSize:'16px',fontFamily:'Instrument Serif, serif',fontStyle:'italic'},
  logoName:{fontSize:'17px',fontWeight:600,color:'var(--text)',letterSpacing:'-0.3px'},
  leftContent:{flex:1,display:'flex',flexDirection:'column',justifyContent:'center',maxWidth:'380px'},
  leftTag:{fontSize:'11px',fontWeight:600,textTransform:'uppercase',letterSpacing:'1.5px',color:'var(--accent)',marginBottom:'16px'},
  leftTitle:{fontFamily:'Instrument Serif, serif',fontSize:'42px',fontWeight:400,color:'var(--text)',lineHeight:1.1,letterSpacing:'-1px',marginBottom:'16px'},
  leftDesc:{fontSize:'15px',color:'var(--text2)',lineHeight:1.7,marginBottom:'36px'},
  featList:{display:'flex',flexDirection:'column',gap:'14px'},
  featItem:{display:'flex',alignItems:'center',gap:'12px'},
  featDot:{width:'32px',height:'32px',background:'var(--surface)',border:'1px solid var(--border)',borderRadius:'8px',display:'flex',alignItems:'center',justifyContent:'center',fontSize:'15px',flexShrink:0},
  featText:{fontSize:'14px',color:'var(--text2)'},
  leftFooter:{display:'flex',alignItems:'center',justifyContent:'space-between',marginTop:'auto',paddingTop:'32px',gap:'12px'},
  isoBadge:{display:'inline-flex',alignItems:'center',gap:'6px',background:'rgba(34,197,94,0.10)',border:'1px solid rgba(34,197,94,0.20)',color:'#4ADE80',padding:'5px 12px',borderRadius:'100px',fontSize:'12px',fontWeight:500},

  right:{background:'var(--bg)',display:'flex',alignItems:'center',justifyContent:'center',padding:'48px 32px'},
  card:{width:'100%',maxWidth:'420px'},
  cardHeader:{marginBottom:'32px'},
  cardTitle:{fontFamily:'Instrument Serif, serif',fontSize:'32px',fontWeight:400,color:'var(--text)',letterSpacing:'-0.8px',marginBottom:'8px'},
  cardSub:{fontSize:'15px',color:'var(--text2)',lineHeight:1.6},

  form:{display:'flex',flexDirection:'column',gap:'20px',marginBottom:'24px'},
  field:{display:'flex',flexDirection:'column'},
  label:{fontSize:'13px',fontWeight:500,color:'var(--text)',marginBottom:'8px',letterSpacing:'0.1px'},
  inputWrap:{position:'relative',display:'flex',alignItems:'center'},
  input:{background:'var(--surface)',border:'1px solid var(--border)',borderRadius:'10px',padding:'11px 14px',fontSize:'14px',color:'var(--text)',outline:'none',transition:'border-color 0.15s',fontFamily:'Inter, sans-serif'},
  eyeBtn:{position:'absolute',right:'10px',background:'transparent',border:'none',cursor:'pointer',fontSize:'16px',padding:'4px 8px',color:'var(--text2)'},
  hint:{fontSize:'12px',marginTop:'6px',transition:'color 0.15s'},
  btnSubmit:{background:'var(--accent)',color:'white',border:'none',borderRadius:'10px',padding:'13px',fontSize:'15px',fontWeight:500,cursor:'pointer',fontFamily:'Inter, sans-serif',transition:'all 0.2s',boxShadow:'0 4px 20px rgba(255,45,32,0.35)'},

  errorBox:{background:'rgba(255,45,32,0.10)',border:'1px solid rgba(255,45,32,0.25)',borderRadius:'10px',padding:'12px 16px',fontSize:'13px',color:'#FF6B63',display:'flex',alignItems:'center',gap:'8px',marginBottom:'20px'},

  successWrap:{display:'flex',flexDirection:'column',alignItems:'center',marginBottom:'32px'},
  checkCircle:{width:'80px',height:'80px',borderRadius:'50%',background:'rgba(34,197,94,0.10)',border:'2px solid rgba(34,197,94,0.30)',display:'flex',alignItems:'center',justifyContent:'center',marginBottom:'24px',boxShadow:'0 0 40px rgba(34,197,94,0.20)'},

  backLink:{textAlign:'center',marginTop:'8px'},
}
