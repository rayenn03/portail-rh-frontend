import { useState, useRef, useEffect } from 'react'
import Layout from '../components/Layout'
import { useAuth } from '../context/AuthContext'
import api from '../api/axios'

const SHORTCUTS = [
  { label: '📅 Solde congé',    text: 'Quel est mon solde de congé restant ?' },
  { label: '📋 Statut demande', text: 'Comment vérifier le statut de ma demande ?' },
  { label: '💰 Faire un prêt',  text: 'Comment faire une demande de prêt ?' },
  { label: '📄 Attestation',    text: 'Comment obtenir une attestation de travail ?' },
  { label: '🏖️ Demande congé',  text: 'Comment soumettre une demande de congé ?' },
  { label: '⏰ Autorisation',   text: 'Comment demander une autorisation de sortie ?' },
]

export default function Chatbot() {
  const { user } = useAuth()

  const [messages, setMessages] = useState([
    {
      role: 'bot',
      text: `Bonjour **${user?.prenom}** ! Je suis **RHConnect**, votre assistant RH ArabSoft.\n\nComment puis-je vous aider aujourd'hui ?`,
    }
  ])
  const [input,   setInput]   = useState('')
  const [loading, setLoading] = useState(false)

  const bottomRef = useRef(null)
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  const sendMessage = async (text) => {
    const msg = (text || input).trim()
    if (!msg || loading) return

    setMessages(prev => [...prev, { role: 'user', text: msg }])
    setInput('')
    setLoading(true)

    try {
      const res = await api.post('/chatbot', { message: msg })
      setMessages(prev => [...prev, { role: 'bot', text: res.data.reply }])
    } catch {
      setMessages(prev => [...prev, {
        role: 'bot',
        text: 'Désolé, je rencontre un problème technique. Veuillez réessayer.',
        error: true,
      }])
    } finally {
      setLoading(false)
    }
  }

  const handleKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  // Gras **texte** → <strong>
  const formatText = (text) =>
    text.split(/(\*\*[^*]+\*\*)/).map((part, i) =>
      part.startsWith('**') && part.endsWith('**')
        ? <strong key={i} style={{ color: 'var(--accent)' }}>{part.slice(2, -2)}</strong>
        : part
    )

  return (
    <Layout title="Assistant RH">
      <div style={s.wrapper}>

        {/* ── Header ── */}
        <div style={s.header}>
          <div style={s.headerLeft}>
            <div style={s.botAvatar}>🤖</div>
            <div>
              <div style={s.botName}>RHConnect — Assistant RH</div>
              <div style={s.botSub}>Propulsé par Gemini AI · ArabSoft</div>
            </div>
          </div>
          <div style={s.onlineBadge}>
            <span style={s.onlineDot} />
            EN LIGNE
          </div>
        </div>

        {/* ── Messages ── */}
        <div style={s.messagesArea}>
          {messages.map((msg, i) => (
            <div key={i} style={msg.role === 'user' ? s.rowUser : s.rowBot}>

              {msg.role === 'bot' && (
                <div style={s.msgAvatar}>
                  {i === 0 ? '🤖' : '⚡'}
                </div>
              )}

              <div style={{
                ...s.bubble,
                ...(msg.role === 'user' ? s.bubbleUser : s.bubbleBot),
                ...(msg.error ? s.bubbleError : {}),
              }}>
                {msg.text.split('\n').map((line, j) => (
                  <span key={j}>{formatText(line)}{j < msg.text.split('\n').length - 1 && <br />}</span>
                ))}
              </div>

              {msg.role === 'user' && (
                <div style={s.userAvatar}>
                  {user?.prenom?.[0]?.toUpperCase()}{user?.nom?.[0]?.toUpperCase()}
                </div>
              )}

            </div>
          ))}

          {/* Typing indicator */}
          {loading && (
            <div style={s.rowBot}>
              <div style={s.msgAvatar}>💬</div>
              <div style={{ ...s.bubble, ...s.bubbleBot, padding: '14px 18px' }}>
                <span style={s.typing}>
                  <span style={s.dot} />
                  <span style={{ ...s.dot, animationDelay: '0.2s' }} />
                  <span style={{ ...s.dot, animationDelay: '0.4s' }} />
                </span>
              </div>
            </div>
          )}

          <div ref={bottomRef} />
        </div>

        {/* ── Raccourcis ── */}
        <div style={s.shortcuts}>
          {SHORTCUTS.map((sc, i) => (
            <button
              key={i}
              style={s.shortcutBtn}
              onClick={() => sendMessage(sc.text)}
              disabled={loading}
            >
              {sc.label}
            </button>
          ))}
        </div>

        {/* ── Saisie ── */}
        <div style={s.inputArea}>
          <textarea
            style={s.textarea}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKey}
            placeholder="Posez votre question RH... (Entrée pour envoyer)"
            rows={1}
            disabled={loading}
          />
          <button
            style={{ ...s.sendBtn, opacity: (!input.trim() || loading) ? 0.5 : 1 }}
            onClick={() => sendMessage()}
            disabled={!input.trim() || loading}
          >
            ➤
          </button>
        </div>

        <div style={s.hint}>Portail RH ArabSoft · Assistant Gemini AI</div>
      </div>

      <style>{`
        @keyframes bounce {
          0%, 60%, 100% { transform: translateY(0); }
          30%            { transform: translateY(-5px); }
        }
      `}</style>
    </Layout>
  )
}

// ── Styles — light theme cohérent avec le reste du portail ──────────────────
const s = {
  wrapper: {
    display: 'flex', flexDirection: 'column',
    height: 'calc(100vh - 120px)',
    background: 'var(--white)',
    borderRadius: 'var(--radius-lg)',
    overflow: 'hidden',
    border: '1px solid var(--border)',
    boxShadow: 'var(--shadow)',
  },

  // Header — bande rouge accent
  header: {
    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
    padding: '16px 20px',
    background: 'var(--accent)',
  },
  headerLeft: { display: 'flex', alignItems: 'center', gap: '12px' },
  botAvatar: {
    width: '40px', height: '40px', borderRadius: '10px',
    background: 'var(--border2)',
    display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '20px',
  },
  botName: { fontSize: '15px', fontWeight: 700, color: 'white' },
  botSub:  { fontSize: '11px', color: 'rgba(255,255,255,0.65)', marginTop: '1px' },
  onlineBadge: {
    display: 'flex', alignItems: 'center', gap: '6px',
    background: 'rgba(255,255,255,0.15)', border: '1px solid rgba(255,255,255,0.25)',
    color: 'white', padding: '4px 10px', borderRadius: '20px',
    fontSize: '10px', fontWeight: 700, letterSpacing: '1px',
  },
  onlineDot: {
    width: '6px', height: '6px', borderRadius: '50%',
    background: '#86efac', boxShadow: '0 0 6px #86efac',
  },

  // Zone messages
  messagesArea: {
    flex: 1, overflowY: 'auto', padding: '20px',
    display: 'flex', flexDirection: 'column', gap: '14px',
    background: 'var(--bg)',
  },

  rowBot:  { display: 'flex', alignItems: 'flex-start', gap: '10px' },
  rowUser: { display: 'flex', justifyContent: 'flex-end', alignItems: 'flex-end', gap: '10px' },

  msgAvatar: {
    width: '32px', height: '32px', borderRadius: '8px', flexShrink: 0,
    background: 'var(--accent-light)', border: '1px solid var(--border)',
    display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '15px',
  },
  userAvatar: {
    width: '32px', height: '32px', borderRadius: '8px', flexShrink: 0,
    background: 'var(--accent)', color: 'white',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    fontSize: '11px', fontWeight: 700,
  },

  bubble: {
    maxWidth: '68%', padding: '12px 16px',
    borderRadius: '12px', fontSize: '13.5px', lineHeight: '1.65',
    fontFamily: 'Inter, sans-serif', whiteSpace: 'pre-wrap',
  },
  bubbleBot: {
    background: 'var(--white)', color: 'var(--text)',
    border: '1px solid var(--border)', borderTopLeftRadius: '2px',
    boxShadow: 'var(--shadow-sm)',
  },
  bubbleUser: {
    background: 'var(--accent)', color: 'white',
    borderTopRightRadius: '2px',
  },
  bubbleError: {
    background: '#FFF1F0', color: 'var(--accent)',
    border: '1px solid #fecaca',
  },

  // Typing dots
  typing: { display: 'flex', gap: '4px', alignItems: 'center' },
  dot: {
    width: '7px', height: '7px', borderRadius: '50%',
    background: 'var(--border2)',
    animation: 'bounce 1s infinite',
    display: 'inline-block',
  },

  // Raccourcis
  shortcuts: {
    display: 'flex', gap: '8px', flexWrap: 'wrap',
    padding: '12px 20px',
    borderTop: '1px solid var(--border)',
    background: 'var(--white)',
  },
  shortcutBtn: {
    padding: '6px 12px', borderRadius: '20px', fontSize: '12px', fontWeight: 500,
    cursor: 'pointer', border: '1px solid var(--border2)',
    background: 'var(--surface)', color: 'var(--text2)',
    fontFamily: 'Inter, sans-serif', transition: 'all 0.15s',
  },

  // Zone saisie
  inputArea: {
    display: 'flex', gap: '10px', padding: '14px 20px',
    background: 'var(--white)',
    borderTop: '1px solid var(--border)',
    alignItems: 'flex-end',
  },
  textarea: {
    flex: 1, padding: '10px 14px', borderRadius: 'var(--radius)',
    resize: 'none', border: '1px solid var(--border2)',
    background: 'var(--bg)', color: 'var(--text)',
    fontSize: '13.5px', fontFamily: 'Inter, sans-serif',
    outline: 'none', lineHeight: '1.5',
  },
  sendBtn: {
    width: '40px', height: '40px', borderRadius: 'var(--radius)',
    flexShrink: 0, background: 'var(--accent)',
    border: 'none', color: 'white', fontSize: '16px',
    cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
    transition: 'opacity 0.15s',
  },

  hint: {
    textAlign: 'center', fontSize: '10px',
    color: 'var(--text3)', padding: '6px',
    background: 'var(--white)', borderTop: '1px solid var(--border)',
  },
}
