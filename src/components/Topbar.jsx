import { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import api from '../api/axios'
import { createEcho } from '../api/echo'

export default function Topbar({ title }) {
  const { user, token } = useAuth()
  const { mode, toggle, theme } = useTheme()
  const [notifOpen, setNotifOpen]     = useState(false)
  const [notifs, setNotifs]           = useState([])
  const [unreadCount, setUnreadCount] = useState(0)

  const fetchNotifs = () => {
    api.get('/notifications')
      .then(res => {
        const data = res.data.notifications || []
        setNotifs(data)
        setUnreadCount(res.data.non_lues || 0)
      })
      .catch(() => {})
  }

  useEffect(() => {
    fetchNotifs()
    // Fallback polling toutes les 30s (au cas où WS coupe)
    const interval = setInterval(fetchNotifs, 30000)
    return () => clearInterval(interval)
  }, [])

  // ─── Souscription WebSocket (temps réel) ─────────────────────────────────
  useEffect(() => {
    if (!user?.id || !token) return
    const echo = createEcho(token)
    try {
      echo.private(`user.${user.id}`)
        .listen('.notification.created', (e) => {
          setNotifs(prev => [{ ...e, lu: false }, ...prev])
          setUnreadCount(c => c + 1)
          try { new Audio('/notification.mp3').play().catch(() => {}) } catch {}
        })
    } catch {}
    // Cleanup garanti : disconnect() dans echo.js pose destroyed=true
    // même si la connexion WS n'est pas encore établie
    return () => { echo.disconnect() }
  }, [user?.id, token])

  const markAllRead = async () => {
    try { await api.put('/notifications/tout-lu'); fetchNotifs() } catch {}
  }

  const markOneRead = async (id) => {
    try { await api.put(`/notifications/${id}/lu`); fetchNotifs() } catch {}
  }

  const styles = makeStyles(theme)

  return (
    <div style={styles.topbar}>
      <div style={styles.title}>{title}</div>
      <div style={styles.actions}>

        {/* Toggle thème */}
        <div
          className="btn-hover"
          style={styles.themeBtn}
          onClick={toggle}
          title={mode === 'dark' ? 'Passer en mode clair' : 'Passer en mode sombre'}
        >
          {mode === 'dark' ? '☀️' : '🌙'}
        </div>

        {/* Notification button */}
        <div className="btn-hover" style={styles.notifBtn} onClick={() => setNotifOpen(!notifOpen)}>
          🔔
          {unreadCount > 0 && (
            <div style={styles.notifBadge}>{unreadCount}</div>
          )}

          {/* Panel */}
          {notifOpen && (
            <div style={{...styles.notifPanel, animation:'slideUp 0.2s ease-out'}} onClick={e => e.stopPropagation()}>
              <div style={styles.notifHeader}>
                <span>Notifications</span>
                {unreadCount > 0 && (
                  <button onClick={markAllRead} style={styles.markAllBtn}>
                    Tout marquer lu
                  </button>
                )}
              </div>

              {notifs.length === 0 ? (
                <div style={styles.notifEmpty}>
                  🔕 Aucune notification
                </div>
              ) : (
                notifs.slice(0, 10).map((n, i) => (
                  <div
                    key={n.id || i}
                    onClick={() => markOneRead(n.id)}
                    className="notif-item"
                    style={{...styles.notifItem, ...(n.lu ? {} : styles.notifUnread)}}
                  >
                    <div style={styles.notifItemTitle}>
                      {!n.lu && <span style={styles.unreadDot}>●</span>}
                      {n.message}
                    </div>
                    <div style={styles.notifItemTime}>
                      {n.created_at
                        ? new Date(n.created_at).toLocaleString('fr-FR', {
                            day:'2-digit', month:'2-digit',
                            hour:'2-digit', minute:'2-digit'
                          })
                        : ''}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        {/* Avatar */}
        <div style={styles.avatar}>
          {user?.photo_url
            ? <img src={user.photo_url} alt="" style={styles.avatarImg} />
            : <>{user?.prenom?.[0]}{user?.nom?.[0]}</>}
        </div>
      </div>
    </div>
  )
}

// ─── Styles théme-aware ─────────────────────────────────────────────────────
const makeStyles = (t) => ({
  topbar:       { height:'64px', borderBottom:`1px solid ${t.border}`, display:'flex', alignItems:'center', justifyContent:'space-between', padding:'0 32px', background:t.bg2, backdropFilter:'blur(20px)', position:'sticky', top:0, zIndex:50 },
  title:        { fontFamily:'Instrument Serif, serif', fontSize:'20px', fontWeight:400, color:t.text },
  actions:      { display:'flex', alignItems:'center', gap:'12px' },
  themeBtn:     { width:'36px', height:'36px', borderRadius:'8px', background:t.surface, border:`1px solid ${t.border}`, display:'flex', alignItems:'center', justifyContent:'center', cursor:'pointer', fontSize:'16px' },
  notifBtn:     { width:'36px', height:'36px', borderRadius:'8px', background:t.surface, border:`1px solid ${t.border}`, display:'flex', alignItems:'center', justifyContent:'center', cursor:'pointer', fontSize:'16px', position:'relative' },
  notifBadge:   { position:'absolute', top:'-6px', right:'-6px', background:t.accent, color:'white', fontSize:'10px', fontWeight:700, width:'18px', height:'18px', borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center', border:`2px solid ${t.bg}` },
  notifPanel:   { position:'absolute', top:'44px', right:0, width:'340px', background:t.bg2, border:`1px solid ${t.border}`, borderRadius:'12px', boxShadow:t.shadow, zIndex:200, maxHeight:'420px', overflowY:'auto' },
  notifHeader:  { padding:'14px 16px', borderBottom:`1px solid ${t.border}`, fontWeight:600, fontSize:'14px', color:t.text, display:'flex', alignItems:'center', justifyContent:'space-between', position:'sticky', top:0, background:t.bg2 },
  markAllBtn:   { fontSize:'11px', color:t.accent, background:'none', border:'none', cursor:'pointer', fontFamily:'Inter, sans-serif', fontWeight:500 },
  notifEmpty:   { padding:'32px', textAlign:'center', fontSize:'13px', color:t.text3 },
  notifItem:    { padding:'12px 16px', borderBottom:`1px solid ${t.border}`, cursor:'pointer', transition:'background 0.1s' },
  notifUnread:  { background:'rgba(255,45,32,0.06)' },
  notifItemTitle:{ fontSize:'13px', color:t.text, marginBottom:'4px', lineHeight:1.4, display:'flex', alignItems:'flex-start', gap:'6px' },
  notifItemTime:{ fontSize:'11px', color:t.text3 },
  unreadDot:    { color:t.accent, fontSize:'10px', flexShrink:0, marginTop:'2px' },
  avatar:       { width:'32px', height:'32px', borderRadius:'50%', background:'linear-gradient(135deg,var(--accent),#c47c25)', display:'flex', alignItems:'center', justifyContent:'center', fontWeight:600, fontSize:'12px', color:'white', cursor:'pointer', overflow:'hidden' },
  avatarImg:    { width:'100%', height:'100%', borderRadius:'50%', objectFit:'cover' },
})
