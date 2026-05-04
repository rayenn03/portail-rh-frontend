import { useEffect, useState, useRef } from 'react'
import Layout from '../components/Layout'
import { useAuth } from '../context/AuthContext'
import api from '../api/axios'

export default function Messages() {
  const { user } = useAuth()
  const [conversations, setConversations] = useState([])
  const [contacts, setContacts]           = useState([])
  const [activeContact, setActiveContact] = useState(null)
  const [messages, setMessages]           = useState([])
  const [input, setInput]                 = useState('')
  const [sending, setSending]             = useState(false)
  const [newChatOpen, setNewChatOpen]     = useState(false)
  const [search, setSearch]               = useState('')
  const bottomRef = useRef(null)

  // ── Data fetching ──────────────────────────────────────────────────
  const fetchConversations = (silent = false) => {
    api.get('/messages')
      .then(res => setConversations(res.data))
      .catch(() => { if (!silent) setConversations([]) })
  }

  const fetchContacts = () => {
    api.get('/messages/contacts')
      .then(res => setContacts(res.data))
      .catch(() => setContacts([]))
  }

  const fetchConversation = (contactId) => {
    api.get(`/messages/conversation/${contactId}`)
      .then(res => {
        setMessages(res.data)
        setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 100)
      })
      .catch(() => setMessages([]))
  }

  useEffect(() => {
    fetchConversations()
    fetchContacts()
    // Polling toutes les 15s pour les nouveaux messages
    const interval = setInterval(() => fetchConversations(true), 15000)
    return () => clearInterval(interval)
  }, [])

  // Ouvrir une conversation
  const openConversation = (contact) => {
    setActiveContact(contact)
    fetchConversation(contact.id)
    setNewChatOpen(false)
  }

  // Envoyer un message
  const sendMessage = async () => {
    const text = input.trim()
    if (!text || !activeContact || sending) return
    setSending(true)
    try {
      const res = await api.post('/messages', {
        destinataire_id: activeContact.id,
        contenu:          text,
      })
      setMessages(prev => [...prev, res.data.data])
      setInput('')
      fetchConversations(true)
      setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 100)
    } catch {
      alert('Erreur lors de l\'envoi.')
    } finally {
      setSending(false)
    }
  }

  const handleKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  // Photo URL (backend renvoie soit une URL complète soit juste le chemin)
  const photoUrl = (u) => {
    if (!u?.photo) return null
    if (u.photo.startsWith('http')) return u.photo
    return `http://127.0.0.1:8000/storage/${u.photo}`
  }

  const initials = (u) => `${u?.prenom?.[0] || ''}${u?.nom?.[0] || ''}`.toUpperCase()

  // Formater heure
  const formatTime = (dt) => {
    if (!dt) return ''
    const d = new Date(dt)
    const now = new Date()
    const isToday = d.toDateString() === now.toDateString()
    return isToday
      ? d.toLocaleTimeString('fr-FR', { hour:'2-digit', minute:'2-digit' })
      : d.toLocaleDateString('fr-FR', { day:'2-digit', month:'2-digit', hour:'2-digit', minute:'2-digit' })
  }

  // Filtrer contacts par recherche
  const filteredContacts = contacts.filter(c =>
    `${c.prenom} ${c.nom}`.toLowerCase().includes(search.toLowerCase())
  )

  const roleLabel = { admin:'Admin RH', chef:'Chef', employe:'Employé' }
  const roleColor = { admin:'#22C55E', chef:'#FF2D20', employe:'#3B82F6' }

  return (
    <Layout title="Messagerie">
      <div style={s.container}>

        {/* ── Colonne GAUCHE : Liste des conversations ── */}
        <div style={s.sidebar}>
          <div style={s.sidebarHeader}>
            <div style={s.sidebarTitle}>Conversations</div>
            <button style={s.newChatBtn} onClick={() => setNewChatOpen(true)}>
              ✏️ Nouveau
            </button>
          </div>

          <div style={s.convList}>
            {conversations.length === 0 ? (
              <div style={s.emptyState}>
                <div style={{fontSize:'32px',marginBottom:'8px'}}>💬</div>
                <div>Aucune conversation</div>
                <button style={{...s.newChatBtn, marginTop:'12px'}} onClick={() => setNewChatOpen(true)}>
                  Démarrer une conversation
                </button>
              </div>
            ) : (
              conversations.map(conv => {
                const active = activeContact?.id === conv.contact.id
                return (
                  <div
                    key={conv.contact.id}
                    onClick={() => openConversation(conv.contact)}
                    style={{...s.convItem, ...(active ? s.convItemActive : {})}}
                  >
                    <div style={s.convAvatar}>
                      {photoUrl(conv.contact)
                        ? <img src={photoUrl(conv.contact)} alt="" style={s.avatarImg} />
                        : initials(conv.contact)}
                    </div>
                    <div style={{flex:1, minWidth:0}}>
                      <div style={s.convTop}>
                        <div style={s.convName}>{conv.contact.prenom} {conv.contact.nom}</div>
                        <div style={s.convTime}>{formatTime(conv.dernier_message.created_at)}</div>
                      </div>
                      <div style={s.convBottom}>
                        <div style={s.convLast}>
                          {conv.dernier_message.expediteur_id === user?.id && '✓ '}
                          {conv.dernier_message.contenu}
                        </div>
                        {conv.non_lus > 0 && (
                          <div style={s.unreadBadge}>{conv.non_lus}</div>
                        )}
                      </div>
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </div>

        {/* ── Colonne DROITE : Zone de chat ── */}
        <div style={s.chatArea}>
          {!activeContact ? (
            <div style={s.chatEmpty}>
              <div style={{fontSize:'72px',marginBottom:'16px'}}>💬</div>
              <div style={s.chatEmptyTitle}>Messagerie interne</div>
              <div style={s.chatEmptyText}>
                Sélectionnez une conversation ou démarrez-en une nouvelle
              </div>
            </div>
          ) : (
            <>
              {/* Header du chat */}
              <div style={s.chatHeader}>
                <div style={s.convAvatar}>
                  {photoUrl(activeContact)
                    ? <img src={photoUrl(activeContact)} alt="" style={s.avatarImg} />
                    : initials(activeContact)}
                </div>
                <div style={{flex:1}}>
                  <div style={s.chatHeaderName}>{activeContact.prenom} {activeContact.nom}</div>
                  <div style={{...s.chatHeaderRole, color: roleColor[activeContact.role]}}>
                    {roleLabel[activeContact.role] || activeContact.role}
                    {activeContact.departement && ` · ${activeContact.departement}`}
                  </div>
                </div>
              </div>

              {/* Messages */}
              <div style={s.messagesArea}>
                {messages.length === 0 ? (
                  <div style={{...s.emptyState, flex:1}}>
                    <div style={{fontSize:'48px',marginBottom:'8px'}}>👋</div>
                    <div>Dites bonjour à {activeContact.prenom} !</div>
                  </div>
                ) : (
                  messages.map((msg, i) => {
                    const mine = msg.expediteur_id === user?.id
                    return (
                      <div key={msg.id || i} style={mine ? s.rowMine : s.rowOther}>
                        <div style={{...s.bubble, ...(mine ? s.bubbleMine : s.bubbleOther)}}>
                          <div>{msg.contenu}</div>
                          <div style={{...s.bubbleTime, color: mine ? 'rgba(255,255,255,0.75)' : 'var(--text3)'}}>
                            {formatTime(msg.created_at)}
                          </div>
                        </div>
                      </div>
                    )
                  })
                )}
                <div ref={bottomRef} />
              </div>

              {/* Input */}
              <div style={s.inputArea}>
                <input
                  style={s.input}
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  onKeyDown={handleKey}
                  placeholder="Écrivez un message..."
                  disabled={sending}
                />
                <button
                  style={{...s.sendBtn, opacity: (!input.trim() || sending) ? 0.5 : 1}}
                  onClick={sendMessage}
                  disabled={!input.trim() || sending}
                >
                  ➤
                </button>
              </div>
            </>
          )}
        </div>

        {/* ── Modal nouvelle conversation ── */}
        {newChatOpen && (
          <div style={s.modalOverlay} onClick={() => setNewChatOpen(false)}>
            <div style={s.modal} onClick={e => e.stopPropagation()}>
              <div style={s.modalHeader}>
                <div style={s.modalTitle}>Nouveau message</div>
                <button style={s.closeBtn} onClick={() => setNewChatOpen(false)}>✕</button>
              </div>
              <input
                style={s.searchInput}
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="🔍 Rechercher un contact..."
                autoFocus
              />
              <div style={s.contactsList}>
                {filteredContacts.length === 0 ? (
                  <div style={s.emptyState}>Aucun contact</div>
                ) : filteredContacts.map(c => (
                  <div key={c.id} style={s.contactItem} onClick={() => openConversation(c)}>
                    <div style={s.convAvatar}>
                      {photoUrl(c) ? <img src={photoUrl(c)} alt="" style={s.avatarImg} /> : initials(c)}
                    </div>
                    <div style={{flex:1}}>
                      <div style={s.convName}>{c.prenom} {c.nom}</div>
                      <div style={{fontSize:'11px', color: roleColor[c.role]}}>
                        {roleLabel[c.role] || c.role}
                        {c.departement && ` · ${c.departement}`}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

      </div>
    </Layout>
  )
}

// ─── STYLES ──────────────────────────────────────────────────────────
const s = {
  container: {
    display:'flex', gap:'0', height:'calc(100vh - 64px - 32px)',
    background:'var(--bg)', borderRadius:'16px', overflow:'hidden',
    border:'1px solid var(--border)', boxShadow:'var(--shadow)',
  },

  // Sidebar (liste conversations)
  sidebar: {
    width:'340px', borderRight:'1px solid var(--border)',
    display:'flex', flexDirection:'column', background:'var(--bg2)',
  },
  sidebarHeader: {
    padding:'18px 20px', borderBottom:'1px solid var(--border)',
    display:'flex', alignItems:'center', justifyContent:'space-between',
  },
  sidebarTitle: { fontSize:'16px', fontWeight:600, color:'var(--text)' },
  newChatBtn: {
    padding:'6px 12px', borderRadius:'6px', fontSize:'12px',
    background:'var(--accent)', color:'white', border:'none', cursor:'pointer',
    fontWeight:600, fontFamily:'Inter, sans-serif',
  },
  convList: { flex:1, overflowY:'auto' },
  emptyState: {
    padding:'40px 20px', textAlign:'center', fontSize:'13px',
    color:'var(--text2)', display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center',
  },

  convItem: {
    display:'flex', gap:'12px', padding:'14px 16px', cursor:'pointer',
    borderBottom:'1px solid var(--border)', transition:'background 0.1s',
  },
  convItemActive: { background:'var(--surface)' },
  convAvatar: {
    width:'44px', height:'44px', borderRadius:'50%', flexShrink:0,
    background:'linear-gradient(135deg, var(--accent), #c47c25)',
    display:'flex', alignItems:'center', justifyContent:'center',
    color:'white', fontSize:'14px', fontWeight:600, overflow:'hidden',
  },
  avatarImg: { width:'100%', height:'100%', objectFit:'cover' },
  convTop: { display:'flex', justifyContent:'space-between', alignItems:'baseline', gap:'8px' },
  convName: {
    fontSize:'13px', fontWeight:600, color:'var(--text)',
    overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap',
  },
  convTime: { fontSize:'10px', color:'var(--text3)', flexShrink:0 },
  convBottom: { display:'flex', justifyContent:'space-between', alignItems:'center', gap:'8px', marginTop:'3px' },
  convLast: {
    fontSize:'12px', color:'var(--text2)',
    overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap', flex:1,
  },
  unreadBadge: {
    minWidth:'18px', height:'18px', padding:'0 6px', borderRadius:'9px',
    background:'var(--accent)', color:'white', fontSize:'10px', fontWeight:700,
    display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0,
  },

  // Chat area
  chatArea: { flex:1, display:'flex', flexDirection:'column', background:'var(--bg)' },
  chatEmpty: {
    flex:1, display:'flex', flexDirection:'column',
    alignItems:'center', justifyContent:'center', color:'var(--text2)',
  },
  chatEmptyTitle: { fontSize:'20px', fontWeight:600, color:'var(--text)', marginBottom:'6px' },
  chatEmptyText:  { fontSize:'13px', color:'var(--text2)' },

  chatHeader: {
    padding:'14px 20px', borderBottom:'1px solid var(--border)',
    display:'flex', alignItems:'center', gap:'12px', background:'var(--bg2)',
  },
  chatHeaderName: { fontSize:'14px', fontWeight:600, color:'var(--text)' },
  chatHeaderRole: { fontSize:'11px', fontWeight:500, marginTop:'2px' },

  messagesArea: {
    flex:1, overflowY:'auto', padding:'20px',
    display:'flex', flexDirection:'column', gap:'8px',
  },
  rowMine:  { display:'flex', justifyContent:'flex-end' },
  rowOther: { display:'flex', justifyContent:'flex-start' },
  bubble: {
    maxWidth:'65%', padding:'10px 14px', borderRadius:'14px',
    fontSize:'13px', lineHeight:1.5, wordBreak:'break-word',
  },
  bubbleMine:  { background:'var(--accent)', color:'white',    borderBottomRightRadius:'4px' },
  bubbleOther: { background:'var(--surface)', color:'var(--text)', border:'1px solid var(--border)', borderBottomLeftRadius:'4px' },
  bubbleTime: { fontSize:'10px', marginTop:'4px', textAlign:'right' },

  inputArea: {
    display:'flex', gap:'10px', padding:'14px 20px',
    borderTop:'1px solid var(--border)', background:'var(--bg2)',
  },
  input: {
    flex:1, padding:'10px 14px', borderRadius:'8px',
    border:'1px solid var(--border)', background:'var(--surface)',
    fontSize:'13px', color:'var(--text)', outline:'none',
    fontFamily:'Inter, sans-serif',
  },
  sendBtn: {
    width:'40px', height:'40px', borderRadius:'8px', flexShrink:0,
    background:'var(--accent)', color:'white', border:'none', cursor:'pointer',
    fontSize:'14px', display:'flex', alignItems:'center', justifyContent:'center',
  },

  // Modal
  modalOverlay: {
    position:'fixed', inset:0, background:'rgba(0,0,0,0.5)',
    display:'flex', alignItems:'center', justifyContent:'center', zIndex:9999,
  },
  modal: {
    width:'480px', maxHeight:'70vh', background:'var(--bg2)',
    borderRadius:'12px', overflow:'hidden', display:'flex', flexDirection:'column',
    border:'1px solid var(--border)', boxShadow:'var(--shadow-lg)',
  },
  modalHeader: {
    padding:'16px 20px', borderBottom:'1px solid var(--border)',
    display:'flex', alignItems:'center', justifyContent:'space-between',
  },
  modalTitle: { fontSize:'15px', fontWeight:600, color:'var(--text)' },
  closeBtn: {
    width:'28px', height:'28px', borderRadius:'6px', background:'var(--surface)',
    border:'none', cursor:'pointer', fontSize:'12px', color:'var(--text2)',
  },
  searchInput: {
    margin:'14px 20px', padding:'10px 14px', borderRadius:'8px',
    border:'1px solid var(--border)', background:'var(--surface)',
    fontSize:'13px', color:'var(--text)', outline:'none',
  },
  contactsList: { flex:1, overflowY:'auto', padding:'0 8px 12px' },
  contactItem: {
    display:'flex', gap:'12px', padding:'10px 12px', cursor:'pointer',
    borderRadius:'8px', alignItems:'center',
  },
}
