import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'

/**
 * Page publique de vérification d'authenticité d'un document PDF
 * émis par le Portail RH ArabSoft.
 *
 * URL attendue : /verify?ref=REF-{id}-{année}&hash={hmac16}
 * Scannable via QR code depuis n'importe quel téléphone — aucune auth.
 */
export default function VerifyDocument() {
  const [params] = useSearchParams()
  const [state, setState] = useState({ loading: true, data: null })

  useEffect(() => {
    const ref  = params.get('ref')
    const hash = params.get('hash')

    if (!ref || !hash) {
      setState({ loading: false, data: { valid: false, reason: 'parametres_manquants' } })
      return
    }

    fetch(`http://127.0.0.1:8000/api/verify?ref=${encodeURIComponent(ref)}&hash=${encodeURIComponent(hash)}`)
      .then(r => r.json())
      .then(data => setState({ loading: false, data }))
      .catch(() => setState({ loading: false, data: { valid: false, reason: 'erreur_reseau' } }))
  }, [params])

  // Animation reveal en cascade après le chargement
  useEffect(() => {
    if (!state.loading) {
      const els = document.querySelectorAll('.reveal')
      els.forEach((el, i) => {
        setTimeout(() => el.classList.add('visible'), 120 + i * 140)
      })
    }
  }, [state.loading])

  return (
    <div style={styles.page}>
      <style>{globalCSS}</style>

      <header style={styles.header}>
        <div style={styles.logoBox}>A</div>
        <div>
          <div style={styles.brandName}>ArabSoft</div>
          <div style={styles.brandTagline}>Vérification d'authenticité</div>
        </div>
      </header>

      <main style={styles.main}>
        {state.loading ? (
          <LoadingState />
        ) : state.data.valid ? (
          <ValidCard data={state.data} />
        ) : (
          <InvalidCard reason={state.data.reason} />
        )}
      </main>

      <footer style={styles.footer}>
        <div>© {new Date().getFullYear()} ArabSoft — Direction des Ressources Humaines</div>
        <div style={{ opacity: 0.6, marginTop: 6 }}>
          Rue 8368, Montplaisir, 1073 Tunis — Tunisie · +216 71 95 12 48
        </div>
      </footer>
    </div>
  )
}

/* ================= LOADING ================= */
function LoadingState() {
  return (
    <div style={styles.loadingWrap}>
      <div style={styles.spinner} />
      <div style={styles.loadingText}>Vérification en cours…</div>
    </div>
  )
}

/* ================= VALID ================= */
function ValidCard({ data }) {
  const emisLe   = data.emis_le   ? new Date(data.emis_le)   : null
  const expireLe = data.expire_le ? new Date(data.expire_le) : null

  return (
    <div style={styles.card}>
      <div className="reveal" style={{ ...styles.badgeValid }}>
        <div style={styles.checkCircle}>✓</div>
        <div>
          <div style={styles.badgeTitle}>DOCUMENT AUTHENTIQUE</div>
          <div style={styles.badgeSub}>Signature cryptographique vérifiée</div>
        </div>
      </div>

      <div className="reveal" style={styles.refBar}>
        <span style={styles.refLabel}>Référence</span>
        <span style={styles.refValue}>{data.reference}</span>
      </div>

      <div className="reveal" style={styles.sectionTitle}>Informations du document</div>

      <table className="reveal" style={styles.table}>
        <tbody>
          <tr>
            <td style={styles.tdLabel}>Type de document</td>
            <td style={styles.tdValue}><strong>{data.type_document}</strong></td>
          </tr>
          <tr>
            <td style={styles.tdLabel}>Bénéficiaire</td>
            <td style={styles.tdValue}>
              {data.employee?.prenom} {data.employee?.nom}
            </td>
          </tr>
          <tr>
            <td style={styles.tdLabel}>Poste</td>
            <td style={styles.tdValue}>{data.employee?.poste || '—'}</td>
          </tr>
          <tr>
            <td style={styles.tdLabel}>Département</td>
            <td style={styles.tdValue}>{data.employee?.departement || '—'}</td>
          </tr>
          <tr>
            <td style={styles.tdLabel}>Émis le</td>
            <td style={styles.tdValue}>
              {emisLe ? emisLe.toLocaleDateString('fr-FR', { dateStyle: 'long' }) : '—'}
            </td>
          </tr>
          <tr>
            <td style={styles.tdLabel}>Valide jusqu'au</td>
            <td style={styles.tdValue}>
              <strong style={{ color: '#22C55E' }}>
                {expireLe ? expireLe.toLocaleDateString('fr-FR', { dateStyle: 'long' }) : '—'}
              </strong>
            </td>
          </tr>
          <tr>
            <td style={styles.tdLabel}>Approuvé par</td>
            <td style={styles.tdValue}>{data.approuve_par}</td>
          </tr>
        </tbody>
      </table>

      <div className="reveal" style={styles.legalNote}>
        🔐 Ce document a été vérifié cryptographiquement via HMAC-SHA256.
        Toute altération du fichier PDF ou de la référence invalide cette signature.
        Pour toute question, contactez la Direction RH d'ArabSoft.
      </div>
    </div>
  )
}

/* ================= INVALID ================= */
function InvalidCard({ reason }) {
  const reasons = {
    format_invalide:      'Format de référence incorrect.',
    non_trouve:           "Aucun document n'a été trouvé avec cette référence.",
    hash_invalide:        'Signature invalide — le document a été altéré ou contrefait.',
    expire:               'Document expiré (la validité de 1 mois est dépassée).',
    parametres_manquants: "L'URL de vérification est incomplète ou corrompue.",
    erreur_reseau:        'Impossible de contacter le serveur de vérification.',
  }

  const message = reasons[reason] || 'Document non reconnu.'

  return (
    <div style={styles.card}>
      <div className="reveal" style={styles.badgeInvalid}>
        <div style={styles.crossCircle}>✕</div>
        <div>
          <div style={styles.badgeTitle}>DOCUMENT NON RECONNU</div>
          <div style={styles.badgeSub}>Vérification échouée</div>
        </div>
      </div>

      <div className="reveal" style={styles.errorBox}>
        <div style={styles.errorLabel}>Motif :</div>
        <div style={styles.errorText}>{message}</div>
      </div>

      <div className="reveal" style={styles.helpBox}>
        <strong style={{ color: 'var(--text)', display: 'block', marginBottom: 8 }}>
          Que faire ?
        </strong>
        Si vous pensez qu'il s'agit d'une erreur, contactez la Direction des
        Ressources Humaines d'ArabSoft aux coordonnées suivantes :
        <div style={{ marginTop: 10, lineHeight: 1.7 }}>
          📞 <strong>+216 71 95 12 48</strong><br />
          📧 <strong>arabsoft@arabsoft.com.tn</strong>
        </div>
      </div>
    </div>
  )
}

/* ================= CSS / Styles ================= */
const globalCSS = `
  body { margin: 0; }
  .reveal {
    opacity: 0;
    transform: translateY(14px);
    transition: opacity .6s cubic-bezier(.22,.61,.36,1), transform .6s cubic-bezier(.22,.61,.36,1);
  }
  .reveal.visible {
    opacity: 1;
    transform: translateY(0);
  }
  @keyframes spin { to { transform: rotate(360deg); } }
  @keyframes pulse {
    0%, 100% { box-shadow: 0 0 0 0 rgba(34,197,94,0.45); }
    50%      { box-shadow: 0 0 0 14px rgba(34,197,94,0); }
  }
`

const styles = {
  page: {
    minHeight: '100vh',
    background: 'var(--bg)',
    color: 'var(--text)',
    fontFamily: 'Inter, -apple-system, sans-serif',
    display: 'flex',
    flexDirection: 'column',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    gap: 12,
    padding: '20px 28px',
    borderBottom: '1px solid var(--border)',
  },
  logoBox: {
    width: 40,
    height: 40,
    background: '#FF2D20',
    borderRadius: 10,
    color: '#fff',
    fontSize: 22,
    fontWeight: 'bold',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandName: { fontSize: 16, fontWeight: 600, letterSpacing: 0.3 },
  brandTagline: {
    fontSize: 10,
    color: 'var(--text2)',
    textTransform: 'uppercase',
    letterSpacing: 1.2,
  },
  main: {
    flex: 1,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '36px 20px',
  },
  card: {
    width: '100%',
    maxWidth: 640,
    background: 'var(--surface)',
    backdropFilter: 'blur(14px)',
    border: '1px solid var(--border)',
    borderRadius: 20,
    padding: '32px 32px 28px',
    boxShadow: '0 20px 60px rgba(0,0,0,0.4)',
  },
  badgeValid: {
    display: 'flex',
    alignItems: 'center',
    gap: 16,
    padding: '18px 20px',
    background: 'linear-gradient(135deg, rgba(34,197,94,0.18), rgba(34,197,94,0.06))',
    border: '1px solid rgba(34,197,94,0.40)',
    borderRadius: 14,
    marginBottom: 20,
  },
  badgeInvalid: {
    display: 'flex',
    alignItems: 'center',
    gap: 16,
    padding: '18px 20px',
    background: 'linear-gradient(135deg, rgba(239,68,68,0.18), rgba(239,68,68,0.06))',
    border: '1px solid rgba(239,68,68,0.40)',
    borderRadius: 14,
    marginBottom: 20,
  },
  checkCircle: {
    width: 48,
    height: 48,
    borderRadius: '50%',
    background: '#22C55E',
    color: '#fff',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: 28,
    fontWeight: 'bold',
    flexShrink: 0,
    animation: 'pulse 2s infinite',
  },
  crossCircle: {
    width: 48,
    height: 48,
    borderRadius: '50%',
    background: '#EF4444',
    color: '#fff',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: 28,
    fontWeight: 'bold',
    flexShrink: 0,
  },
  badgeTitle: { fontSize: 18, fontWeight: 700, letterSpacing: 0.5 },
  badgeSub: { fontSize: 12, color: 'var(--text2)', marginTop: 2 },
  refBar: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '10px 16px',
    background: 'rgba(255,45,32,0.08)',
    border: '1px solid rgba(255,45,32,0.25)',
    borderRadius: 8,
    marginBottom: 20,
  },
  refLabel: {
    fontSize: 10,
    color: 'var(--text2)',
    textTransform: 'uppercase',
    letterSpacing: 1.2,
  },
  refValue: {
    fontFamily: 'monospace',
    fontSize: 14,
    color: '#FF2D20',
    fontWeight: 600,
    letterSpacing: 0.5,
  },
  sectionTitle: {
    fontSize: 11,
    color: '#FF2D20',
    textTransform: 'uppercase',
    letterSpacing: 1.5,
    fontWeight: 600,
    marginBottom: 10,
    paddingBottom: 6,
    borderBottom: '1px solid rgba(255,45,32,0.25)',
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
    marginBottom: 20,
  },
  tdLabel: {
    padding: '10px 12px 10px 0',
    fontSize: 12,
    color: 'var(--text2)',
    borderBottom: '1px solid var(--border)',
    width: '42%',
  },
  tdValue: {
    padding: '10px 0',
    fontSize: 13,
    color: 'var(--text)',
    borderBottom: '1px solid var(--border)',
  },
  legalNote: {
    marginTop: 18,
    padding: '14px 16px',
    background: 'rgba(34,197,94,0.06)',
    border: '1px dashed rgba(34,197,94,0.3)',
    borderRadius: 8,
    fontSize: 11.5,
    color: '#86EFAC',
    lineHeight: 1.6,
  },
  errorBox: {
    padding: '14px 18px',
    background: 'rgba(239,68,68,0.08)',
    borderRadius: 10,
    border: '1px solid rgba(239,68,68,0.25)',
    marginBottom: 18,
  },
  errorLabel: {
    fontSize: 10,
    color: '#FCA5A5',
    textTransform: 'uppercase',
    letterSpacing: 1.2,
    marginBottom: 6,
  },
  errorText: { fontSize: 14, color: 'var(--text)', lineHeight: 1.5 },
  helpBox: {
    padding: '16px 18px',
    background: 'var(--surface)',
    border: '1px solid var(--border)',
    borderRadius: 10,
    fontSize: 12.5,
    color: 'var(--text2)',
    lineHeight: 1.5,
  },
  loadingWrap: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 20,
  },
  spinner: {
    width: 48,
    height: 48,
    borderRadius: '50%',
    border: '3px solid rgba(255,45,32,0.2)',
    borderTopColor: '#FF2D20',
    animation: 'spin 1s linear infinite',
  },
  loadingText: {
    fontSize: 13,
    color: 'var(--text2)',
    letterSpacing: 0.5,
  },
  footer: {
    padding: '20px 28px',
    textAlign: 'center',
    fontSize: 11,
    color: '#71717a',
    borderTop: '1px solid var(--border)',
  },
}
