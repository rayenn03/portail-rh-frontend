import { useEffect, useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import Layout from '../components/Layout'
import { useAuth } from '../context/AuthContext'
import api from '../api/axios'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from 'recharts'

// Animated counter: counts from 0 to value in ~700ms
function AnimatedNumber({ value }) {
  const [display, setDisplay] = useState(0)
  const raf = useRef(null)
  useEffect(() => {
    if (value === '—' || value === undefined) { setDisplay('—'); return }
    const target = Number(value)
    if (isNaN(target)) { setDisplay(value); return }
    const start = Date.now()
    const duration = 700
    const tick = () => {
      const elapsed = Date.now() - start
      const progress = Math.min(elapsed / duration, 1)
      const eased = 1 - Math.pow(1 - progress, 3)
      setDisplay(Math.round(eased * target))
      if (progress < 1) raf.current = requestAnimationFrame(tick)
    }
    raf.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf.current)
  }, [value])
  return <>{display}</>
}

export default function Dashboard() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [stats, setStats]       = useState(null)
  const [recentes, setRecentes] = useState([])
  const [loading, setLoading]   = useState(true)

  useEffect(() => {
    if (!user) return
    if (user.role === 'admin' || user.role === 'chef') {
      Promise.all([
        api.get('/users/dashboard').catch(() => ({ data: null })),
        api.get('/demandes').catch(() => ({ data: [] })),
      ]).then(([statsRes, demandesRes]) => {
        setStats(statsRes.data)
        setRecentes((demandesRes.data ?? []).slice(0, 4))
      }).finally(() => setLoading(false))
    } else {
      api.get('/me/stats')
        .then(res => setStats(res.data))
        .catch(() => setStats(null))
        .finally(() => setLoading(false))
    }
  }, [user])

  if (user?.role === 'admin' || user?.role === 'chef') {
    return <AdminChefDashboard user={user} stats={stats} recentes={recentes} loading={loading} navigate={navigate} />
  }
  return <EmployeDashboard user={user} stats={stats} loading={loading} navigate={navigate} />
}

// ── Helpers graphiques ────────────────────────────────────────────────────
const MOIS_FR = ['', 'Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Jun', 'Jul', 'Aoû', 'Sep', 'Oct', 'Nov', 'Déc']
const TYPE_COLORS = {
  conge: '#FF2D20', pret: '#3B82F6', autorisation: '#8B5CF6',
  document: '#22C55E', situation: '#F59E0B',
}
const TYPE_LABELS_CHART = {
  conge: 'Congé', pret: 'Prêt', autorisation: 'Autorisation',
  document: 'Document', situation: 'Situation',
}
const TooltipBar = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div style={{ background: 'var(--bg2)', border: '1px solid var(--border)', borderRadius: 8, padding: '8px 14px', fontSize: 12 }}>
      <div style={{ color: 'var(--text2)', marginBottom: 2 }}>{label}</div>
      <div style={{ color: 'var(--accent)', fontWeight: 700 }}>{payload[0].value} demande{payload[0].value > 1 ? 's' : ''}</div>
    </div>
  )
}
const TooltipPie = ({ active, payload }) => {
  if (!active || !payload?.length) return null
  return (
    <div style={{ background: 'var(--bg2)', border: '1px solid var(--border)', borderRadius: 8, padding: '8px 14px', fontSize: 12 }}>
      <div style={{ color: payload[0].payload.fill, fontWeight: 700 }}>{payload[0].name}</div>
      <div style={{ color: 'var(--text)' }}>{payload[0].value} demande{payload[0].value > 1 ? 's' : ''}</div>
    </div>
  )
}

/* ─── Dashboard Admin / Chef ─────────────────────────────────────────────── */
function AdminChefDashboard({ user, stats, recentes, loading, navigate }) {
  const statCards = [
    { label: 'Demandes en attente', value: stats?.demandes_en_attente ?? '—', icon: '📋', color: 'var(--accent)', bg: 'rgba(255,45,32,0.10)', border: 'rgba(255,45,32,0.30)' },
    { label: 'Demandes approuvées', value: stats?.demandes_approuvees ?? '—', icon: '✅', color: 'var(--green)', bg: 'rgba(34,197,94,0.10)', border: 'rgba(34,197,94,0.25)' },
    { label: 'Total employés',      value: stats?.total_employes ?? '—',      icon: '👥', color: 'var(--blue)',  bg: 'rgba(59,130,246,0.10)', border: 'rgba(59,130,246,0.25)' },
    { label: 'Total demandes',      value: stats?.total_demandes ?? '—',      icon: '📂', color: '#8B5CF6',     bg: 'rgba(139,92,246,0.10)', border: 'rgba(139,92,246,0.25)' },
  ]

  return (
    <Layout title="Tableau de bord">
      <div style={styles.welcome}>
        <div>
          <h2 style={styles.welcomeTitle}>Bonjour, {user?.prenom} 👋</h2>
          <p style={styles.welcomeSub}>Voici un aperçu de l'activité RH d'aujourd'hui.</p>
        </div>
        <div style={styles.dateBadge}>
          📅 {new Date().toLocaleDateString('fr-FR', { weekday:'long', year:'numeric', month:'long', day:'numeric' })}
        </div>
      </div>

      {loading ? (
        <div style={styles.statsGrid}>
          {[0,1,2,3].map(i => (
            <div key={i} className="skeleton" style={{height:'110px'}} />
          ))}
        </div>
      ) : (
        <div style={styles.statsGrid}>
          {statCards.map((s, i) => (
            <div key={i} className="card-hover" style={{...styles.statCard, background: s.bg, border: `1px solid ${s.border}`}}>
              <div style={{...styles.statIcon, background: s.bg, color: s.color}}>{s.icon}</div>
              <div style={{...styles.statNum, color: s.color}}><AnimatedNumber value={s.value} /></div>
              <div style={styles.statLabel}>{s.label}</div>
            </div>
          ))}
        </div>
      )}

      <div style={styles.grid2}>
        <div className="card-hover" style={styles.card}>
          <div style={{...styles.cardTitle, display:'flex', justifyContent:'space-between', alignItems:'center'}}>
            <span>Demandes récentes</span>
            <button onClick={() => navigate('/all-demandes')} style={styles.linkBtn}>Voir tout →</button>
          </div>
          {recentes.length === 0 ? (
            <div style={{textAlign:'center', padding:'24px 0', color:'var(--text2)', fontSize:'13px'}}>
              Aucune demande pour l'instant
            </div>
          ) : recentes.map((d, i) => {
            const nom = d.employee ? `${d.employee.prenom} ${d.employee.nom}` : '—'
            const initiales = d.employee ? `${d.employee.prenom?.[0] ?? ''}${d.employee.nom?.[0] ?? ''}` : '??'
            const statutInfo = adminStatutMeta[d.statut] ?? { label: d.statut, sc: 'pending' }
            return (
              <div key={i} className="table-row" style={{...styles.reqItem, borderBottom: i < recentes.length-1 ? '1px solid var(--border)' : 'none', borderRadius:'8px', padding:'12px 8px'}}>
                <div style={styles.reqAvatar}>{initiales.toUpperCase()}</div>
                <div style={{flex:1}}>
                  <div style={styles.reqName}>{nom}</div>
                  <div style={styles.reqType}>{typeLabelsAdmin[d.type] ?? d.type}</div>
                </div>
                <div style={{textAlign:'right'}}>
                  <div style={styles.reqDate}>
                    {new Date(d.created_at).toLocaleDateString('fr-FR')}
                  </div>
                  <div style={{...styles.badge, ...badgeStyle[statutInfo.sc]}}>{statutInfo.label}</div>
                </div>
              </div>
            )
          })}
        </div>

        <div className="card-hover" style={styles.card}>
          <div style={styles.cardTitle}>Solde de congés</div>
          {[
            { label:'Congés annuels',       used:18, total:30, color:'var(--accent)' },
            { label:'Congés maladie',       used:3,  total:10, color:'var(--blue)' },
            { label:'Congés exceptionnels', used:1,  total:5,  color:'var(--green)' },
          ].map((c, i) => (
            <div key={i} style={{marginBottom:'20px'}}>
              <div style={{display:'flex',justifyContent:'space-between',fontSize:'13px',marginBottom:'8px'}}>
                <span style={{color:'var(--text2)'}}>{c.label}</span>
                <span style={{fontWeight:600,color:'var(--text)'}}>{c.used} / {c.total} jours</span>
              </div>
              <div style={styles.progressBg}>
                <div style={{...styles.progressFill, width:`${(c.used/c.total)*100}%`, background:c.color}} />
              </div>
            </div>
          ))}
          <div style={styles.infoBox}>
            💡 Il vous reste <strong style={{color:'var(--accent)'}}>12 jours</strong> de congés annuels utilisables avant le 31 décembre 2026.
          </div>
        </div>
      </div>

      {/* ── Graphiques analytiques ── */}
      {!loading && (
        <div style={{...styles.grid2, marginTop:'20px'}}>

          {/* BarChart — demandes par mois */}
          <div className="card-hover" style={styles.card}>
            <div style={styles.cardTitle}>📈 Demandes par mois</div>
            {(stats?.par_mois ?? []).length === 0 ? (
              <div style={{textAlign:'center', padding:'32px 0', color:'var(--text2)', fontSize:'13px'}}>Aucune donnée disponible</div>
            ) : (
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={(stats.par_mois ?? []).map(m => ({
                  mois: MOIS_FR[m.mois] + (m.annee !== new Date().getFullYear() ? ` ${m.annee}` : ''),
                  total: m.total,
                }))} barSize={28}>
                  <XAxis dataKey="mois" tick={{ fontSize: 11, fill: 'var(--text2)' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: 'var(--text2)' }} axisLine={false} tickLine={false} allowDecimals={false} width={24} />
                  <Tooltip content={<TooltipBar />} cursor={{ fill: 'var(--surface)' }} />
                  <Bar dataKey="total" fill="var(--accent)" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>

          {/* PieChart — répartition par type */}
          <div className="card-hover" style={styles.card}>
            <div style={styles.cardTitle}>🥧 Répartition par type</div>
            {(stats?.par_type ?? []).length === 0 ? (
              <div style={{textAlign:'center', padding:'32px 0', color:'var(--text2)', fontSize:'13px'}}>Aucune donnée disponible</div>
            ) : (
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie
                    data={(stats.par_type ?? []).map(t => ({
                      name: TYPE_LABELS_CHART[t.type] ?? t.type,
                      value: t.total,
                      fill: TYPE_COLORS[t.type] ?? '#94A3B8',
                    }))}
                    cx="50%" cy="50%"
                    innerRadius={50} outerRadius={80}
                    paddingAngle={3} dataKey="value"
                  >
                    {(stats.par_type ?? []).map((t, i) => (
                      <Cell key={i} fill={TYPE_COLORS[t.type] ?? '#94A3B8'} />
                    ))}
                  </Pie>
                  <Tooltip content={<TooltipPie />} />
                  <Legend
                    iconType="circle" iconSize={8}
                    formatter={v => <span style={{ color: 'var(--text2)', fontSize: 11 }}>{v}</span>}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>

        </div>
      )}

    </Layout>
  )
}

/* ─── Dashboard Employé ───────────────────────────────────────────────────── */
const typeLabels = {
  conge: 'Congé', pret: 'Prêt', situation: 'Situation', autorisation: 'Autorisation', document: 'Document'
}
const statutMeta = {
  en_attente:     { label: 'En attente',  sc: 'pending' },
  valide_chef:    { label: 'Validé chef', sc: 'processing' },
  approuvee:      { label: 'Approuvée',   sc: 'approved' },
  approuvee_direct: { label: 'Approuvée', sc: 'approved' },
  refusee:        { label: 'Refusée',     sc: 'refused' },
}

function EmployeDashboard({ user, stats, loading, navigate }) {
  const conge = stats?.conges
  const recentes = stats?.recentes ?? []

  const empStatCards = [
    { label: 'En attente',  value: stats?.en_attente ?? '—', icon: '⏳', color: '#EA580C',      bg: 'rgba(249,115,22,0.10)', border: 'rgba(249,115,22,0.25)' },
    { label: 'Approuvées',  value: stats?.approuvees ?? '—', icon: '✅', color: 'var(--green)', bg: 'rgba(34,197,94,0.10)', border: 'rgba(34,197,94,0.25)' },
    { label: 'Refusées',    value: stats?.refusees   ?? '—', icon: '❌', color: '#EF4444',      bg: 'rgba(239,68,68,0.10)', border: 'rgba(239,68,68,0.25)' },
    { label: 'Total',       value: stats?.total      ?? '—', icon: '📂', color: 'var(--blue)',  bg: 'rgba(59,130,246,0.10)', border: 'rgba(59,130,246,0.25)' },
  ]

  const congesData = conge ? [
    { label: 'Congés annuels',       used: conge.annuel_pris,      total: conge.annuel_total,      color: 'var(--accent)' },
    { label: 'Congés maladie',       used: conge.maladie_pris,     total: conge.maladie_total,     color: 'var(--blue)' },
    { label: 'Congés exceptionnels', used: conge.exceptionnel_pris, total: conge.exceptionnel_total, color: 'var(--green)' },
  ] : []

  const resteAnnuel = conge ? conge.annuel_total - conge.annuel_pris : null

  return (
    <Layout title="Tableau de bord">
      {/* Welcome */}
      <div style={styles.welcome}>
        <div>
          <h2 style={styles.welcomeTitle}>Bonjour, {user?.prenom} 👋</h2>
          <p style={styles.welcomeSub}>Voici un aperçu de votre espace RH.</p>
        </div>
        <div style={styles.dateBadge}>
          📅 {new Date().toLocaleDateString('fr-FR', { weekday:'long', year:'numeric', month:'long', day:'numeric' })}
        </div>
      </div>

      {/* Stats */}
      {loading ? (
        <div style={styles.statsGrid}>
          {[0,1,2,3].map(i => (
            <div key={i} className="skeleton" style={{height:'110px'}} />
          ))}
        </div>
      ) : (
        <div style={styles.statsGrid}>
          {empStatCards.map((s, i) => (
            <div key={i} className="card-hover" style={{...styles.statCard, background: s.bg, border: `1px solid ${s.border}`}}>
              <div style={{...styles.statIcon, background: s.bg, color: s.color}}>{s.icon}</div>
              <div style={{...styles.statNum, color: s.color}}><AnimatedNumber value={s.value} /></div>
              <div style={styles.statLabel}>{s.label}</div>
            </div>
          ))}
        </div>
      )}

      <div style={styles.grid2}>
        {/* Mes demandes récentes */}
        <div className="card-hover" style={styles.card}>
          <div style={{...styles.cardTitle, display:'flex', justifyContent:'space-between', alignItems:'center'}}>
            <span>Mes demandes récentes</span>
            <button onClick={() => navigate('/demandes')} style={styles.linkBtn}>Voir tout →</button>
          </div>
          {!loading && recentes.length === 0 && (
            <div style={styles.emptyState}>
              <div style={{fontSize:'32px', marginBottom:'8px'}}>📋</div>
              <div style={{color:'var(--text2)', fontSize:'13px'}}>Aucune demande pour l'instant</div>
              <button onClick={() => navigate('/demandes')} style={{...styles.primaryBtn, marginTop:'12px'}}>
                + Créer une demande
              </button>
            </div>
          )}
          {recentes.map((r, i) => {
            const meta = statutMeta[r.statut] ?? { label: r.statut, sc: 'pending' }
            return (
              <div key={i} className="table-row" style={{...styles.reqItem, borderBottom: i < recentes.length-1 ? '1px solid var(--border)' : 'none'}}>
                <div style={{...styles.reqAvatar, background: 'linear-gradient(135deg,var(--accent),#c47c25)'}}>
                  {(typeLabels[r.type] ?? r.type).slice(0,2).toUpperCase()}
                </div>
                <div style={{flex:1}}>
                  <div style={styles.reqName}>{typeLabels[r.type] ?? r.type}</div>
                  <div style={styles.reqType}>
                    {r.date_debut ? new Date(r.date_debut).toLocaleDateString('fr-FR') : '—'}
                    {r.date_fin ? ` → ${new Date(r.date_fin).toLocaleDateString('fr-FR')}` : ''}
                  </div>
                </div>
                <div style={styles.badge}>
                  <div style={{...styles.badge, ...badgeStyle[meta.sc]}}>{meta.label}</div>
                </div>
              </div>
            )
          })}
        </div>

        {/* Solde congés + actions */}
        <div style={{display:'flex', flexDirection:'column', gap:'16px'}}>
          <div className="card-hover" style={styles.card}>
            <div style={styles.cardTitle}>Mon solde de congés {conge ? new Date().getFullYear() : ''}</div>
            {loading ? (
              <div style={styles.loader}>⏳</div>
            ) : !conge ? (
              <div style={{color:'var(--text2)', fontSize:'13px', textAlign:'center', padding:'16px 0'}}>
                Aucun solde enregistré pour cette année.
              </div>
            ) : (
              <>
                {congesData.map((c, i) => (
                  <div key={i} style={{marginBottom:'18px'}}>
                    <div style={{display:'flex',justifyContent:'space-between',fontSize:'13px',marginBottom:'7px'}}>
                      <span style={{color:'var(--text2)'}}>{c.label}</span>
                      <span style={{fontWeight:600,color:'var(--text)'}}>{c.used} / {c.total} jours</span>
                    </div>
                    <div style={styles.progressBg}>
                      <div style={{
                        ...styles.progressFill,
                        width: c.total > 0 ? `${Math.min((c.used/c.total)*100, 100)}%` : '0%',
                        background: c.color
                      }} />
                    </div>
                    <div style={{fontSize:'11px', color:'var(--text3)', marginTop:'4px'}}>
                      {c.total - c.used} jours restants
                    </div>
                  </div>
                ))}
                {resteAnnuel !== null && (
                  <div style={styles.infoBox}>
                    💡 Il vous reste <strong style={{color:'var(--accent)'}}>{resteAnnuel} jour{resteAnnuel > 1 ? 's' : ''}</strong> de congés annuels utilisables avant le 31 décembre {new Date().getFullYear()}.
                  </div>
                )}
              </>
            )}
          </div>

          {/* Actions rapides */}
          <div className="card-hover" style={styles.card}>
            <div style={styles.cardTitle}>Actions rapides</div>
            <div style={{display:'flex', flexDirection:'column', gap:'10px'}}>
              <button onClick={() => navigate('/demandes')} className="btn-hover" style={styles.actionBtn}>
                <span style={styles.actionIcon}>📋</span>
                <span>Nouvelle demande</span>
              </button>
              <button onClick={() => navigate('/demandes')} className="btn-hover" style={{...styles.actionBtn, background:'rgba(59,130,246,0.10)', color:'var(--blue)', border:'1px solid rgba(59,130,246,0.20)'}}>
                <span style={styles.actionIcon}>📂</span>
                <span>Mes demandes</span>
              </button>
              <button onClick={() => navigate('/profil')} className="btn-hover" style={{...styles.actionBtn, background:'rgba(34,197,94,0.10)', color:'var(--green)', border:'1px solid rgba(34,197,94,0.20)'}}>
                <span style={styles.actionIcon}>👤</span>
                <span>Mon profil</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  )
}

/* ─── Styles & badge helpers ─────────────────────────────────────────────── */
const typeLabelsAdmin = {
  conge: 'Congé', pret: 'Prêt', situation: 'Situation',
  autorisation: 'Autorisation', document: 'Document',
}

const adminStatutMeta = {
  en_attente:       { label: 'En attente',  sc: 'pending' },
  valide_chef:      { label: 'Validé chef', sc: 'processing' },
  approuvee:        { label: 'Approuvée',   sc: 'approved' },
  approuvee_direct: { label: 'Approuvée',   sc: 'approved' },
  refusee:          { label: 'Refusée',     sc: 'refused' },
}

const badgeStyle = {
  pending:    { background:'rgba(234,88,12,0.15)', color:'#EA580C', border:'1px solid rgba(234,88,12,0.25)' },
  approved:   { background:'rgba(34,197,94,0.15)', color:'#22C55E', border:'1px solid rgba(34,197,94,0.25)' },
  processing: { background:'rgba(59,130,246,0.15)', color:'#60A5FA', border:'1px solid rgba(59,130,246,0.25)' },
  refused:    { background:'rgba(255,45,32,0.15)', color:'#FF6B63', border:'1px solid rgba(255,45,32,0.25)' },
}

const styles = {
  welcome:      {display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:'28px',flexWrap:'wrap',gap:'12px'},
  welcomeTitle: {fontFamily:'Instrument Serif, serif',fontSize:'28px',fontWeight:400,color:'var(--text)',letterSpacing:'-0.5px',marginBottom:'4px'},
  welcomeSub:   {fontSize:'14px',color:'var(--text2)'},
  dateBadge:    {background:'var(--surface)',border:'1px solid var(--border)',borderRadius:'8px',padding:'8px 16px',fontSize:'13px',color:'var(--text2)'},
  loader:       {textAlign:'center',padding:'40px',color:'var(--text2)'},
  statsGrid:    {display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:'16px',marginBottom:'24px'},
  statCard:     {background:'var(--surface)',border:'1px solid var(--border)',borderRadius:'var(--radius)',padding:'22px',backdropFilter:'blur(20px)'},
  statIcon:     {width:'44px',height:'44px',borderRadius:'10px',display:'flex',alignItems:'center',justifyContent:'center',fontSize:'20px',marginBottom:'14px'},
  statNum:      {fontFamily:'Instrument Serif, serif',fontSize:'36px',fontWeight:400,lineHeight:1,marginBottom:'4px'},
  statLabel:    {fontSize:'12px',color:'var(--text2)',fontWeight:500},
  grid2:        {display:'grid',gridTemplateColumns:'1fr 1fr',gap:'20px'},
  card:         {background:'var(--surface)',border:'1px solid var(--border)',borderRadius:'var(--radius)',padding:'24px',backdropFilter:'blur(20px)'},
  cardTitle:    {fontFamily:'Instrument Serif, serif',fontSize:'16px',fontWeight:400,color:'var(--text)',marginBottom:'20px'},
  reqItem:      {display:'flex',alignItems:'center',gap:'12px',padding:'12px 0'},
  reqAvatar:    {width:'36px',height:'36px',borderRadius:'8px',display:'flex',alignItems:'center',justifyContent:'center',fontSize:'11px',fontWeight:600,color:'white',flexShrink:0,background:'linear-gradient(135deg,var(--accent),#c47c25)'},
  reqName:      {fontSize:'13px',fontWeight:500,color:'var(--text)',marginBottom:'2px'},
  reqType:      {fontSize:'11px',color:'var(--text2)'},
  reqDate:      {fontSize:'11px',color:'var(--text2)',marginBottom:'4px'},
  badge:        {fontSize:'10px',fontWeight:600,padding:'3px 8px',borderRadius:'20px',display:'inline-block'},
  progressBg:   {background:'var(--border)',borderRadius:'4px',height:'8px',overflow:'hidden'},
  progressFill: {height:'100%',borderRadius:'4px',transition:'width 0.5s ease'},
  infoBox:      {background:'rgba(255,45,32,0.08)',border:'1px solid rgba(255,45,32,0.15)',borderRadius:'8px',padding:'12px 14px',fontSize:'12px',color:'var(--text2)',marginTop:'8px'},
  emptyState:   {textAlign:'center',padding:'24px 0'},
  linkBtn:      {background:'none',border:'none',color:'var(--accent)',fontSize:'12px',cursor:'pointer',fontWeight:500,padding:0},
  primaryBtn:   {background:'var(--accent)',color:'white',border:'none',borderRadius:'8px',padding:'8px 16px',fontSize:'12px',fontWeight:600,cursor:'pointer',boxShadow:'0 4px 20px rgba(255,45,32,0.35)'},
  actionBtn:    {display:'flex',alignItems:'center',gap:'10px',background:'rgba(255,45,32,0.10)',color:'var(--accent)',border:'1px solid rgba(255,45,32,0.20)',borderRadius:'8px',padding:'12px 14px',fontSize:'13px',fontWeight:500,cursor:'pointer',textAlign:'left'},
  actionIcon:   {fontSize:'16px'},
}
