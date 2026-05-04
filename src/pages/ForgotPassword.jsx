import { useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../api/axios'

export default function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await api.post('/forgot-password', { email })
      setSubmitted(true)
    } catch (err) {
      const status = err.response?.status
      if (status === 409) setError('Une demande est déjà en cours de traitement.')
      else if (status === 422) setError('Aucun compte ne correspond à cet email.')
      else setError(err.response?.data?.message || 'Une erreur est survenue. Réessayez.')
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
              <div style={styles.leftTag}>Récupération de compte</div>
              <h2 style={styles.leftTitle}>
                Mot de passe<br/>
                <em style={{fontStyle:'italic',color:'var(--accent)'}}>oublié ?</em>
              </h2>
              <p style={styles.leftDesc}>
                Pas de panique. Soumettez une demande à l'administrateur RH et vous recevrez un lien sécurisé pour réinitialiser votre mot de passe.
              </p>

              <div style={styles.featList}>
                {[
                  { icon:'📧', text:'Saisissez votre email professionnel' },
                  { icon:'👨‍💼', text:'L\'administrateur examine la demande' },
                  { icon:'🔗', text:'Recevez un lien sécurisé par email' },
                  { icon:'🔒', text:'Définissez un nouveau mot de passe' },
                ].map((f, i) => (
                  <div key={i} style={styles.featItem}>
                    <div style={styles.featDot}>{f.icon}</div>
                    <span style={styles.featText}>{f.text}</span>
                  </div>
                ))}
              </div>
            </div>

            <div style={styles.leftFooter}>
              <div style={styles.isoBadge}>✓ Sécurisé · Lien expirant en 15 min</div>
              <span style={{fontSize:'12px',color:'#71717A'}}>© 2026 ArabSoft</span>
            </div>
          </div>
        </div>

        {/* RIGHT — Form */}
        <div style={styles.right}>
          <div style={styles.card}>
            {!submitted ? (
              <>
                <div style={styles.cardHeader}>
                  <h1 style={styles.cardTitle}>Mot de passe oublié ?</h1>
                  <p style={styles.cardSub}>Entrez votre adresse email et nous enverrons votre demande à l'administrateur RH.</p>
                </div>

                {error && (
                  <div style={styles.errorBox}>
                    <span>⚠️</span> {error}
                  </div>
                )}

                <form onSubmit={handleSubmit} style={styles.form}>
                  <div style={styles.field}>
                    <label style={styles.label}>Email</label>
                    <input
                      type="email"
                      placeholder="votre@gmail.com"
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      required
                      style={styles.input}
                      onFocus={e => e.target.style.borderColor = 'var(--accent)'}
                      onBlur={e => e.target.style.borderColor = 'var(--border)'}
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    style={{...styles.btnSubmit, opacity: loading ? 0.7 : 1}}
                  >
                    {loading ? '⏳ Envoi en cours...' : 'Envoyer la demande →'}
                  </button>
                </form>
              </>
            ) : (
              <div style={styles.successWrap}>
                <div style={styles.checkCircle}>
                  <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#22C55E" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12"/>
                  </svg>
                </div>
                <h1 style={{...styles.cardTitle,marginBottom:'12px',textAlign:'center'}}>Demande envoyée !</h1>
                <p style={{...styles.cardSub,textAlign:'center',marginBottom:'8px'}}>
                  Votre demande a été envoyée à l'administrateur.
                </p>
                <p style={{fontSize:'14px',color:'var(--text2)',textAlign:'center',lineHeight:1.6}}>
                  Vous recevrez un email à <strong style={{color:'var(--accent)'}}>{email}</strong> dès qu'elle sera approuvée.
                </p>
              </div>
            )}

            <div style={styles.backLink}>
              <Link to="/login" style={{fontSize:'13px',color:'var(--accent)',textDecoration:'none',fontWeight:500}}>
                ← Retour à la connexion
              </Link>
            </div>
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
  input:{background:'var(--surface)',border:'1px solid var(--border)',borderRadius:'10px',padding:'11px 14px',fontSize:'14px',color:'var(--text)',outline:'none',transition:'border-color 0.15s',fontFamily:'Inter, sans-serif'},
  btnSubmit:{background:'var(--accent)',color:'white',border:'none',borderRadius:'10px',padding:'13px',fontSize:'15px',fontWeight:500,cursor:'pointer',fontFamily:'Inter, sans-serif',transition:'all 0.2s',boxShadow:'0 4px 20px rgba(255,45,32,0.35)'},

  errorBox:{background:'rgba(255,45,32,0.10)',border:'1px solid rgba(255,45,32,0.25)',borderRadius:'10px',padding:'12px 16px',fontSize:'13px',color:'#FF6B63',display:'flex',alignItems:'center',gap:'8px',marginBottom:'20px'},

  successWrap:{display:'flex',flexDirection:'column',alignItems:'center',marginBottom:'32px'},
  checkCircle:{width:'80px',height:'80px',borderRadius:'50%',background:'rgba(34,197,94,0.10)',border:'2px solid rgba(34,197,94,0.30)',display:'flex',alignItems:'center',justifyContent:'center',marginBottom:'24px',boxShadow:'0 0 40px rgba(34,197,94,0.20)'},

  backLink:{textAlign:'center',marginTop:'8px'},
}
