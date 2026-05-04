import { useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import { useState, useEffect } from 'react'
import api from '../api/axios'

const NAV_ITEMS = [
  { path:'/dashboard',       icon:'📊', label:'Tableau de bord',        roles:['admin','chef','employe'] },
  { path:'/demandes',        icon:'📋', label:'Mes Demandes',            roles:['employe'] },
  { path:'/all-demandes',    icon:'📂', label:'Toutes les Demandes',     roles:['admin','chef'] },
  { path:'/employes',        icon:'👥', label:'Employés',                roles:['admin'] },
  { path:'/messages',        icon:'💬', label:'Messagerie',              roles:['admin','chef','employe'] },
  { path:'/password-resets', icon:'🔑', label:'Réinit. mots de passe',   roles:['admin'] },
  { path:'/profil',          icon:'👤', label:'Mon Profil',              roles:['admin','chef','employe'] },
]

export default function Sidebar() {
  const { user, logout } = useAuth()
  const { theme }        = useTheme()
  const navigate         = useNavigate()
  const location         = useLocation()

  // ── État collapse persisté ────────────────────────────────────────────────
  const [collapsed, setCollapsed] = useState(
    () => localStorage.getItem('sidebarCollapsed') === 'true'
  )

  // ── Badge notifications non lues ──────────────────────────────────────────
  const [unread, setUnread]         = useState(0)
  const [unreadMsgs, setUnreadMsgs] = useState(0)

  // Sync CSS var → Layout s'adapte automatiquement
  useEffect(() => {
    document.documentElement.style.setProperty('--sidebar-w', collapsed ? '64px' : '240px')
    localStorage.setItem('sidebarCollapsed', String(collapsed))
  }, [collapsed])

  // Init CSS var au montage
  useEffect(() => {
    const saved = localStorage.getItem('sidebarCollapsed') === 'true'
    document.documentElement.style.setProperty('--sidebar-w', saved ? '64px' : '240px')
  }, [])

  // Fetch non lues (polling 30s) — notifications + messages
  useEffect(() => {
    const fetch = () => {
      api.get('/notifications').then(r => setUnread(r.data.non_lues || 0)).catch(() => {})
      api.get('/messages/non-lus').then(r => setUnreadMsgs(r.data.non_lus || 0)).catch(() => {})
    }
    fetch()
    const t = setInterval(fetch, 30000)
    return () => clearInterval(t)
  }, [])

  const handleLogout = async () => { await logout(); navigate('/') }
  const initials     = user ? `${user.prenom?.[0] ?? ''}${user.nom?.[0] ?? ''}` : 'U'
  const roleLabel    = { admin:'Gestionnaire RH', chef:'Chef Hiérarchique', employe:'Employé' }[user?.role] || 'Utilisateur'
  const filtered     = NAV_ITEMS.filter(i => i.roles.includes(user?.role))
  const s            = makeStyles(theme, collapsed)

  return (
    <>
      <link href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Inter:wght@300;400;500;600&display=swap" rel="stylesheet" />

      <div style={s.sidebar}>

        {/* ── Logo ── */}
        <div style={s.logo}>
          <div style={s.logoMark}>A</div>
          {!collapsed && (
            <span style={s.logoName}>
              Arab<span style={{color:'var(--accent)'}}>Soft</span>
            </span>
          )}
        </div>

        {/* ── User info ── */}
        {!collapsed && (
          <div style={s.userBox}>
            <div style={s.avatar}>
              {user?.photo_url
                ? <img src={user.photo_url} alt="" style={s.avatarImg} />
                : initials}
            </div>
            <div style={{flex:1, minWidth:0}}>
              <div style={s.userName} title={`${user?.prenom} ${user?.nom}`}>
                {user?.prenom} {user?.nom}
              </div>
              <div style={s.userRole}>{roleLabel}</div>
            </div>
          </div>
        )}

        {/* Avatar seul en mode réduit */}
        {collapsed && (
          <div style={{padding:'12px 0', display:'flex', justifyContent:'center'}}>
            <div style={{...s.avatar, width:'36px', height:'36px'}} title={`${user?.prenom} ${user?.nom}`}>
              {user?.photo_url
                ? <img src={user.photo_url} alt="" style={s.avatarImg} />
                : initials}
            </div>
          </div>
        )}

        {/* ── Nav ── */}
        <nav style={s.nav}>
          {!collapsed && <div style={s.navSection}>Navigation</div>}

          {filtered.map(item => {
            const active = location.pathname === item.path
            const isDashboard = item.path === '/dashboard'
            const isMessages  = item.path === '/messages'
            const badgeCount  = isDashboard ? unread : (isMessages ? unreadMsgs : 0)
            const showBadge   = badgeCount > 0
            return (
              <div
                key={item.path}
                onClick={() => navigate(item.path)}
                className="nav-item"
                title={collapsed ? item.label : undefined}
                style={{
                  ...s.navItem,
                  ...(active ? s.navItemActive : {}),
                  justifyContent: collapsed ? 'center' : 'flex-start',
                  padding: collapsed ? '12px 0' : '10px 12px',
                  margin: collapsed ? '2px 8px' : '0 8px',
                }}
              >
                {active && <div style={s.activeLine} />}

                <div style={{position:'relative', display:'inline-flex'}}>
                  <span style={s.navIcon}>{item.icon}</span>
                  {/* Badge non lues */}
                  {showBadge && (
                    <span style={s.badge}>
                      {badgeCount > 9 ? '9+' : badgeCount}
                    </span>
                  )}
                </div>

                {!collapsed && <span style={{flex:1}}>{item.label}</span>}

                {/* Badge inline (mode étendu) */}
                {!collapsed && showBadge && (
                  <span style={s.badgeInline}>{badgeCount > 9 ? '9+' : badgeCount}</span>
                )}
              </div>
            )
          })}
        </nav>

        {/* ── Bouton collapse ── */}
        <div style={s.collapseArea}>
          <button
            onClick={() => setCollapsed(c => !c)}
            style={s.collapseBtn}
            title={collapsed ? 'Développer la sidebar' : 'Réduire la sidebar'}
          >
            {collapsed ? '→' : '← Réduire'}
          </button>
        </div>

        {/* ── Logout ── */}
        <div style={s.bottom}>
          <button
            onClick={handleLogout}
            style={{...s.logoutBtn, justifyContent: collapsed ? 'center' : 'flex-start'}}
            title={collapsed ? 'Se déconnecter' : undefined}
          >
            <span>🚪</span>
            {!collapsed && <span>Se déconnecter</span>}
          </button>
        </div>

      </div>
    </>
  )
}

// ── Styles ──────────────────────────────────────────────────────────────────
const makeStyles = (t, collapsed) => ({
  sidebar: {
    width: collapsed ? '64px' : '240px',
    height: '100vh',
    background: t.bg2,
    backdropFilter: 'blur(20px)',
    borderRight: `1px solid ${t.border}`,
    display: 'flex',
    flexDirection: 'column',
    position: 'fixed',
    top: 0, left: 0,
    zIndex: 100,
    transition: 'width 0.25s ease',
    overflow: 'hidden',
  },

  logo: {
    padding: collapsed ? '20px 0' : '20px',
    borderBottom: `1px solid ${t.border}`,
    display: 'flex',
    alignItems: 'center',
    justifyContent: collapsed ? 'center' : 'flex-start',
    gap: '10px',
    minHeight: '64px',
  },
  logoMark: {
    width: '32px', height: '32px', flexShrink: 0,
    background: 'var(--accent)', borderRadius: '8px',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    color: 'white', fontWeight: 700, fontSize: '14px',
    fontFamily: 'Instrument Serif, serif', fontStyle: 'italic',
  },
  logoName: {
    fontSize: '16px', fontWeight: 600, color: t.text,
    letterSpacing: '-0.3px', whiteSpace: 'nowrap',
  },

  userBox: {
    padding: '14px 16px',
    borderBottom: `1px solid ${t.border}`,
    display: 'flex', alignItems: 'center', gap: '10px',
    background: t.surface,
  },
  avatar: {
    width: '36px', height: '36px', borderRadius: '50%', flexShrink: 0,
    background: 'linear-gradient(135deg, var(--accent), #c47c25)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    fontWeight: 600, fontSize: '13px', color: 'white', overflow: 'hidden',
  },
  avatarImg: { width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' },
  userName: {
    fontSize: '13px', fontWeight: 600, color: t.text,
    overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
  },
  userRole: { fontSize: '11px', color: 'var(--accent)', fontWeight: 500 },

  nav:        { flex: 1, padding: '8px 0', overflowY: 'auto', overflowX: 'hidden' },
  navSection: { padding: '12px 20px 4px', fontSize: '10px', textTransform: 'uppercase', letterSpacing: '1px', color: t.text3, fontWeight: 600, whiteSpace: 'nowrap' },
  navItem: {
    display: 'flex', alignItems: 'center', gap: '10px',
    fontSize: '13.5px', color: t.text2,
    cursor: 'pointer', transition: 'all 0.15s',
    position: 'relative', borderRadius: '8px', whiteSpace: 'nowrap',
  },
  navItemActive: { color: 'var(--accent)', background: 'rgba(255,45,32,0.10)' },
  activeLine: {
    position: 'absolute', left: 0, top: '6px', bottom: '6px',
    width: '3px', background: 'var(--accent)', borderRadius: '0 3px 3px 0',
  },
  navIcon: { width: '18px', textAlign: 'center', fontSize: '16px', flexShrink: 0 },

  // Badge rouge sur l'icône (mode réduit)
  badge: {
    position: 'absolute', top: '-6px', right: '-8px',
    background: 'var(--accent)', color: 'white',
    fontSize: '9px', fontWeight: 700,
    width: '16px', height: '16px', borderRadius: '50%',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    lineHeight: 1,
  },
  // Badge inline (mode étendu, à droite du label)
  badgeInline: {
    background: 'var(--accent)', color: 'white',
    fontSize: '10px', fontWeight: 700,
    padding: '1px 6px', borderRadius: '10px', lineHeight: '16px',
    minWidth: '18px', textAlign: 'center',
  },

  collapseArea: {
    padding: collapsed ? '10px 0' : '6px 12px',
    borderTop: `1px solid ${t.border}`,
    display: 'flex',
    justifyContent: collapsed ? 'center' : 'stretch',
  },
  collapseBtn: {
    background: t.surface, border: `1px solid ${t.border}`,
    color: t.text2, cursor: 'pointer', borderRadius: '8px',
    fontSize: collapsed ? '14px' : '11px', fontWeight: 500,
    padding: collapsed ? '6px 10px' : '6px 10px',
    width: collapsed ? 'auto' : '100%',
    fontFamily: 'Inter, sans-serif', transition: 'all 0.15s',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    gap: '4px',
  },

  bottom: {
    padding: collapsed ? '12px 0' : '14px 16px',
    borderTop: `1px solid ${t.border}`,
    display: 'flex',
    justifyContent: collapsed ? 'center' : 'stretch',
  },
  logoutBtn: {
    display: 'flex', alignItems: 'center', gap: '8px',
    fontSize: '13px', color: t.text3, cursor: 'pointer',
    background: 'none', border: 'none',
    fontFamily: 'Inter, sans-serif', transition: 'color 0.15s', padding: 0,
    width: '100%',
  },
})
