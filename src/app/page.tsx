'use client'

import React, { useState, useRef, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import Papa from 'papaparse'

function isLate(dateStr: string, status: string) {
  if (status === 'payée') return false
  const due = new Date(dateStr)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return due < today
}

function daysLate(dateStr: string) {
  const due = new Date(dateStr)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return Math.floor((today.getTime() - due.getTime()) / (1000 * 60 * 60 * 24))
}

function WebGLHero() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const gl = canvas.getContext('webgl')
    if (!gl) return
    const vs = `attribute vec3 position; void main() { gl_Position = vec4(position, 1.0); }`
    const fs = `precision highp float; uniform vec2 resolution; uniform float time; uniform float xScale; uniform float yScale; uniform float distortion; void main() { vec2 p = (gl_FragCoord.xy * 2.0 - resolution) / min(resolution.x, resolution.y); float d = length(p) * distortion; float rx = p.x * (1.0 + d); float gx = p.x; float bx = p.x * (1.0 - d); float r = 0.04 / abs(p.y + sin((rx + time) * xScale) * yScale); float g = 0.04 / abs(p.y + sin((gx + time) * xScale) * yScale); float b = 0.04 / abs(p.y + sin((bx + time) * xScale) * yScale); gl_FragColor = vec4(r, g, b, 1.0); }`
    const compile = (type: number, src: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); return s }
    const prog = gl.createProgram()!
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, vs))
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, fs))
    gl.linkProgram(prog)
    gl.useProgram(prog)
    const buf = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buf)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,0,1,-1,0,-1,1,0,1,-1,0,-1,1,0,1,1,0]), gl.STATIC_DRAW)
    const pos = gl.getAttribLocation(prog, 'position')
    gl.enableVertexAttribArray(pos)
    gl.vertexAttribPointer(pos, 3, gl.FLOAT, false, 0, 0)
    const timeLoc = gl.getUniformLocation(prog, 'time')
    const resLoc = gl.getUniformLocation(prog, 'resolution')
    const xScaleLoc = gl.getUniformLocation(prog, 'xScale')
    const yScaleLoc = gl.getUniformLocation(prog, 'yScale')
    const distLoc = gl.getUniformLocation(prog, 'distortion')
    gl.uniform1f(xScaleLoc, 1.0)
    gl.uniform1f(yScaleLoc, 0.4)
    gl.uniform1f(distLoc, 0.04)
    const resize = () => { canvas.width = canvas.offsetWidth; canvas.height = canvas.offsetHeight; gl.viewport(0, 0, canvas.width, canvas.height) }
    resize()
    window.addEventListener('resize', resize)
    let t = 0; let raf: number
    const loop = () => { t += 0.007; gl.uniform1f(timeLoc, t); gl.uniform2f(resLoc, canvas.width, canvas.height); gl.drawArrays(gl.TRIANGLES, 0, 6); raf = requestAnimationFrame(loop) }
    loop()
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', resize) }
  }, [])
  return <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />
}

const plans = [
  { name: 'Free', desc: 'Pour tester sans risque', price: '0', period: 'pour toujours', features: ['5 factures par mois', 'Génération IA de relances', '1 niveau de relance', 'Copier/coller manuel'], excluded: ['Envoi email direct', 'Dashboard statistiques'], cta: 'Commencer gratuitement', popular: false },
  { name: 'Pro', desc: 'Pour les pros qui veulent leur cash', price: '19', period: '/mois', features: ['Factures illimitées', '3 niveaux de relance IA', 'Envoi email direct en 1 clic', 'Dashboard & statistiques', 'Historique complet'], excluded: ['Multi-utilisateurs'], cta: "Commencer l'essai gratuit", popular: true },
  { name: 'Business', desc: 'Pour les agences et équipes', price: '49', period: '/mois', features: ['Tout le plan Pro', 'Multi-utilisateurs', 'Domaine email personnalisé', 'Export PDF des relances', 'Support prioritaire', 'Onboarding dédié'], excluded: [], cta: 'Nous contacter', popular: false },
]

export default function Home() {
  const [invoices, setInvoices] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [generatingId, setGeneratingId] = useState<string | null>(null)
  const [sendingId, setSendingId] = useState<string | null>(null)
  const [messages, setMessages] = useState<Record<string, string>>({})
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [sentIds, setSentIds] = useState<string[]>([])
  const [visible, setVisible] = useState(false)
  const [user, setUser] = useState<any>(null)
  const [profile, setProfile] = useState<any>(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const t = setTimeout(() => setVisible(true), 100)
    return () => clearTimeout(t)
  }, [])

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setUser(data.user)
      if (data.user) fetchProfile(data.user.id)
    })
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
      if (session?.user) fetchProfile(session.user.id)
      else setProfile(null)
    })
    return () => listener.subscription.unsubscribe()
  }, [])

  const fetchProfile = async (userId: string) => {
    const { data } = await supabase.from('profiles').select('*').eq('id', userId).single()
    setProfile(data)
  }

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false)
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleSignOut = async () => {
    await supabase.auth.signOut()
    setMenuOpen(false)
  }

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    Papa.parse(file, {
      header: true,
      complete: (results) => {
        setInvoices(results.data as any[])
        setMessage(`${results.data.length} factures chargées`)
      }
    })
  }

  const saveToSupabase = async () => {
    setLoading(true)
    const { error } = await supabase.from('invoices').insert(
      invoices.map((inv) => ({
        invoice_number: inv.numero_facture,
        client_name: inv.client,
        client_email: inv.email,
        amount: parseFloat(inv.montant),
        due_date: inv.date_echeance,
        status: inv.statut === 'payée' ? 'paid' : 'unpaid',
      }))
    )
    if (error) setMessage('Erreur : ' + error.message)
    else setMessage('Factures sauvegardées !')
    setLoading(false)
  }

  const generateMessage = async (inv: any) => {
    const id = inv.numero_facture
    setGeneratingId(id)
    const days = daysLate(inv.date_echeance)
    const level = days > 30 ? 3 : days > 15 ? 2 : 1
    const tone = level === 1 ? 'cordial et poli' : level === 2 ? 'ferme et professionnel' : 'formel, mention mise en demeure'
    const prompt = `Génère un email de relance ${tone} pour :
- Client : ${inv.client}
- Facture : ${inv.numero_facture}
- Montant : ${inv.montant} €
- Retard : ${days} jours
Commence par "Objet :" puis laisse une ligne vide et écris l'email. Maximum 100 mots.`
    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt })
      })
      const data = await res.json()
      setMessages(prev => ({ ...prev, [id]: data.message }))
      setExpandedId(id)
    } catch {
      setMessages(prev => ({ ...prev, [id]: 'Erreur lors de la génération.' }))
    }
    setGeneratingId(null)
  }

  const sendEmail = async (inv: any) => {
    const id = inv.numero_facture
    const msg = messages[id]
    if (!msg || !inv.email) return
    setSendingId(id)
    const lines = msg.split('\n')
    const subjectLine = lines.find((l: string) => l.startsWith('Objet :'))
    const subject = subjectLine ? subjectLine.replace('Objet :', '').trim() : 'Relance facture'
    const body = lines.slice(lines.indexOf(subjectLine || '') + 1).join('\n').trim()
    try {
      const res = await fetch('/api/send-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ to: inv.email, subject, message: body })
      })
      const data = await res.json()
      if (data.success) {
        setSentIds(prev => [...prev, id])
        setMessage(`Email envoyé à ${inv.email} !`)
      } else {
        setMessage('Erreur : ' + data.error)
      }
    } catch {
      setMessage('Erreur réseau.')
    }
    setSendingId(null)
  }

  const lateInvoices = invoices.filter(inv => isLate(inv.date_echeance, inv.statut))
  const totalLate = lateInvoices.reduce((sum, inv) => sum + parseFloat(inv.montant || 0), 0)
  const initials = profile?.full_name
    ? profile.full_name.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2)
    : user?.email?.slice(0, 2).toUpperCase() || '??'

  return (
    <div className="min-h-screen bg-black text-white" style={{ fontFamily: "'Inter', system-ui, sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@200;300;400;500;600&display=swap');
        .fade-in { opacity: 0; transform: translateY(24px); transition: opacity 0.9s ease, transform 0.9s ease; }
        .fade-in.visible { opacity: 1; transform: translateY(0); }
        .fd1{transition-delay:0.1s}.fd2{transition-delay:0.25s}.fd3{transition-delay:0.4s}.fd4{transition-delay:0.6s}
        .dashboard-card {
          background: linear-gradient(135deg, rgba(255,255,255,0.06) 0%, rgba(255,255,255,0.02) 100%);
          border: 1px solid rgba(255,255,255,0.08);
          box-shadow: 0 32px 80px rgba(0,0,0,0.6), inset 0 1px 0 rgba(255,255,255,0.06), 0 0 60px rgba(74,222,128,0.08);
          backdrop-filter: blur(20px);
        }
        .hover-row:hover{background:rgba(255,255,255,0.02)}
        .float-anim{animation:float 7s ease-in-out infinite}
        @keyframes float{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}
        .btn-g{background:linear-gradient(135deg,#4ade80,#22c55e);transition:all 0.3s ease}
        .btn-g:hover{transform:translateY(-1px);box-shadow:0 8px 24px rgba(74,222,128,0.25)}
        .nav-blur{background:rgba(0,0,0,0.72);backdrop-filter:blur(24px);border-bottom:1px solid rgba(255,255,255,0.05)}
        .dropdown{
          background:linear-gradient(135deg,rgba(18,18,18,0.98),rgba(10,10,10,0.98));
          border:1px solid rgba(255,255,255,0.08);
          box-shadow:0 24px 60px rgba(0,0,0,0.8),inset 0 1px 0 rgba(255,255,255,0.05);
          backdrop-filter:blur(20px);
          animation:dropIn 0.2s ease;
        }
        @keyframes dropIn{from{opacity:0;transform:translateY(-8px)}to{opacity:1;transform:translateY(0)}}
        .avatar-btn{background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);cursor:pointer;transition:all 0.2s ease}
        .avatar-btn:hover{border-color:rgba(74,222,128,0.3);background:rgba(74,222,128,0.04)}
        .menu-item{transition:background 0.15s ease;cursor:pointer;border-radius:10px}
        .menu-item:hover{background:rgba(255,255,255,0.04)}
      `}</style>

      {/* NAVBAR */}
      <nav className="nav-blur fixed top-0 w-full z-50">
        <div className="max-w-6xl mx-auto px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-1.5 h-1.5 bg-green-400 rounded-full" style={{ boxShadow: '0 0 8px rgba(74,222,128,0.9)' }}></div>
            <span className="text-white text-sm" style={{ fontWeight: 300, letterSpacing: '0.15em', textTransform: 'uppercase' }}>
              AI<span className="text-green-400 mx-1.5">·</span>Cash Collector
            </span>
          </div>

          <div className="flex gap-3 items-center">
            {!user ? (
              <>
                <a href="/login" className="text-sm text-zinc-500 hover:text-white transition-colors duration-300" style={{ fontWeight: 300 }}>Connexion</a>
                <a href="/login" className="px-5 py-2 text-sm rounded-full text-black font-medium btn-g">Commencer</a>
              </>
            ) : (
              <div className="relative" ref={menuRef}>
                <button onClick={() => setMenuOpen(!menuOpen)}
                  className="avatar-btn flex items-center gap-2.5 px-3 py-1.5 rounded-full">
                  <div className="w-6 h-6 rounded-full flex items-center justify-center"
                    style={{ background: 'rgba(74,222,128,0.12)', border: '1px solid rgba(74,222,128,0.25)' }}>
                    <span style={{ color: '#4ade80', fontSize: '10px', fontWeight: 500 }}>{initials}</span>
                  </div>
                  <span style={{ color: 'rgba(255,255,255,0.5)', fontSize: '12px', fontWeight: 300 }}>
                    {profile?.full_name?.split(' ')[0] || user.email?.split('@')[0]}
                  </span>
                  <span style={{ color: 'rgba(255,255,255,0.2)', fontSize: '9px' }}>{menuOpen ? '▲' : '▼'}</span>
                </button>

                {menuOpen && (
                  <div className="dropdown absolute right-0 top-12 w-72 rounded-2xl z-50 overflow-hidden">
                    {/* Profil header */}
                    <div className="px-5 py-4" style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                      <div className="flex items-center gap-3 mb-3">
                        <div className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0"
                          style={{ background: 'rgba(74,222,128,0.08)', border: '1px solid rgba(74,222,128,0.18)' }}>
                          <span style={{ color: '#4ade80', fontSize: '13px', fontWeight: 400 }}>{initials}</span>
                        </div>
                        <div className="min-w-0">
                          <p className="text-white truncate" style={{ fontSize: '13px', fontWeight: 400 }}>
                            {profile?.full_name || 'Utilisateur'}
                          </p>
                          <p className="truncate" style={{ color: 'rgba(255,255,255,0.25)', fontSize: '11px', fontWeight: 300 }}>
                            {user.email}
                          </p>
                        </div>
                      </div>
                      {profile?.company && (
                        <p style={{ color: 'rgba(255,255,255,0.2)', fontSize: '11px', fontWeight: 300 }}>
                          🏢 {profile.company}
                        </p>
                      )}
                    </div>

                    {/* Plan */}
                    <div className="px-5 py-3" style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                      <div className="flex items-center justify-between">
                        <span style={{ color: 'rgba(255,255,255,0.25)', fontSize: '11px', fontWeight: 300 }}>Plan actuel</span>
                        <span className="px-2.5 py-0.5 rounded-full"
                          style={{ background: 'rgba(74,222,128,0.07)', color: '#4ade80', border: '1px solid rgba(74,222,128,0.12)', fontSize: '10px', fontWeight: 400 }}>
                          Free
                        </span>
                      </div>
                    </div>

                    {/* Email expéditeur */}
                    <div className="px-5 py-3" style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                      <p style={{ color: 'rgba(255,255,255,0.18)', fontSize: '10px', fontWeight: 300, marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.07em' }}>
                        Email expéditeur
                      </p>
                      <p className="truncate" style={{ color: 'rgba(255,255,255,0.4)', fontSize: '12px', fontWeight: 300 }}>
                        {profile?.sender_email || user.email}
                      </p>
                    </div>

                    {/* Actions */}
                    <div className="px-3 py-3 space-y-1">
                      <a href="#pricing" onClick={() => setMenuOpen(false)}
                        className="menu-item flex items-center gap-2 px-3 py-2.5 w-full"
                        style={{ color: 'rgba(255,255,255,0.35)', fontSize: '12px', fontWeight: 300 }}>
                        <span style={{ color: '#4ade80', fontSize: '12px' }}>↑</span>
                        Passer au Pro
                      </a>
                      <button onClick={handleSignOut}
                        className="menu-item flex items-center gap-2 px-3 py-2.5 w-full text-left"
                        style={{ color: 'rgba(248,113,113,0.55)', fontSize: '12px', fontWeight: 300, background: 'none', border: 'none' }}>
                        <span style={{ fontSize: '12px' }}>→</span>
                        Se déconnecter
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </nav>

      {/* HERO */}
      <section className="relative flex flex-col items-center justify-start overflow-hidden pt-28 pb-24" style={{ minHeight: '100vh' }}>
        <WebGLHero />
        <div className="absolute inset-0" style={{ background: 'linear-gradient(180deg,rgba(0,0,0,0.78) 0%,rgba(0,0,0,0.88) 60%,rgba(0,0,0,0.96) 100%)' }} />
        <div className="absolute pointer-events-none" style={{ top: '30%', left: '50%', transform: 'translate(-50%,-50%)', width: '700px', height: '700px', background: 'radial-gradient(circle,rgba(74,222,128,0.04) 0%,transparent 70%)', borderRadius: '50%' }} />

        <div className={`relative z-10 text-center px-6 max-w-4xl mx-auto w-full fade-in ${visible ? 'visible' : ''}`}>

          <div className={`fade-in fd1 ${visible ? 'visible' : ''} inline-flex items-center gap-2 mb-10`}
            style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '100px', padding: '6px 16px' }}>
            <span className="w-1.5 h-1.5 bg-green-400 rounded-full animate-pulse"></span>
            <span style={{ color: 'rgba(255,255,255,0.35)', fontSize: '11px', fontWeight: 300, letterSpacing: '0.12em', textTransform: 'uppercase' }}>Relances automatiques · IA</span>
          </div>

          <h1 className={`fade-in fd2 ${visible ? 'visible' : ''} mb-5`}
            style={{ fontSize: 'clamp(2rem,4.5vw,3.5rem)', fontWeight: 200, lineHeight: 1.18, letterSpacing: '-0.025em' }}>
            Vos clients tardent à payer.<br />
            <span style={{ color: '#4ade80', fontWeight: 300 }}>Récupérez votre argent.</span><br />
            <span style={{ color: 'rgba(255,255,255,0.22)', fontWeight: 200 }}>Automatiquement.</span>
          </h1>

          <p className={`fade-in fd3 ${visible ? 'visible' : ''} mb-14 mx-auto`}
            style={{ fontSize: '1rem', color: 'rgba(255,255,255,0.32)', fontWeight: 300, lineHeight: 1.9, maxWidth: '420px' }}>
            Importez vos factures. L'IA détecte les retards,<br />rédige les relances et les envoie à votre place.
          </p>

          {/* DASHBOARD CARD */}
          <div className={`fade-in fd4 ${visible ? 'visible' : ''} float-anim dashboard-card rounded-3xl overflow-hidden mx-auto`}
            style={{ maxWidth: '820px' }}>
            <div className="flex items-center justify-between px-6 py-4" style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
              <div className="flex items-center gap-3">
                <div className="flex gap-1.5">
                  <div className="w-2 h-2 rounded-full" style={{ background: 'rgba(248,113,113,0.5)' }}></div>
                  <div className="w-2 h-2 rounded-full" style={{ background: 'rgba(250,204,21,0.5)' }}></div>
                  <div className="w-2 h-2 rounded-full" style={{ background: 'rgba(74,222,128,0.5)' }}></div>
                </div>
                <span style={{ color: 'rgba(255,255,255,0.2)', fontSize: '11px', fontWeight: 300 }}>
                  {invoices.length > 0
                    ? `${invoices.length} factures · ${lateInvoices.length} en retard · ${totalLate.toLocaleString('fr-FR')} € à récupérer`
                    : 'ai-cash-collector · dashboard'}
                </span>
              </div>
              <div className="flex gap-2">
                {invoices.length > 0 && (
                  <button onClick={saveToSupabase} disabled={loading}
                    className="px-3 py-1.5 rounded-full"
                    style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)', color: 'rgba(255,255,255,0.4)', fontSize: '11px', fontWeight: 300 }}>
                    {loading ? 'Sauvegarde...' : 'Sauvegarder'}
                  </button>
                )}
                <label className="cursor-pointer px-4 py-1.5 rounded-full text-black font-medium btn-g" style={{ fontSize: '11px' }}>
                  + Importer CSV
                  <input type="file" accept=".csv" onChange={handleFile} className="hidden" />
                </label>
              </div>
            </div>

            {invoices.length === 0 ? (
              <div className="py-14 text-center">
                <div className="w-9 h-9 rounded-xl flex items-center justify-center mx-auto mb-4"
                  style={{ background: 'rgba(74,222,128,0.06)', border: '1px solid rgba(74,222,128,0.1)' }}>
                  <span style={{ color: '#4ade80', fontSize: '16px' }}>↑</span>
                </div>
                <p style={{ color: 'rgba(255,255,255,0.2)', fontSize: '13px', fontWeight: 300, marginBottom: '4px' }}>Aucune facture importée</p>
                <p style={{ color: 'rgba(255,255,255,0.1)', fontSize: '11px', fontWeight: 300 }}>Format : numero_facture, client, email, montant, date_echeance, statut</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                      {['N° Facture', 'Client', 'Montant', 'Échéance', 'Statut', 'Action'].map(h => (
                        <th key={h} className="px-5 py-3 text-left" style={{ fontSize: '10px', fontWeight: 300, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.2)' }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {invoices.map((inv, i) => {
                      const late = isLate(inv.date_echeance, inv.statut)
                      const days = daysLate(inv.date_echeance)
                      const isPaid = inv.statut === 'payée'
                      const id = inv.numero_facture
                      const hasMsg = !!messages[id]
                      const isGenerating = generatingId === id
                      const isSending = sendingId === id
                      const isSent = sentIds.includes(id)
                      return (
                        <React.Fragment key={id || i}>
                          <tr className="hover-row" style={{ borderBottom: '1px solid rgba(255,255,255,0.03)', transition: 'background 0.2s' }}>
                            <td className="px-5 py-3 font-mono" style={{ color: 'rgba(255,255,255,0.2)', fontSize: '10px' }}>{inv.numero_facture}</td>
                            <td className="px-5 py-3" style={{ color: 'rgba(255,255,255,0.6)', fontWeight: 300, fontSize: '13px' }}>{inv.client}</td>
                            <td className="px-5 py-3 text-white" style={{ fontWeight: 400, fontSize: '13px' }}>{parseFloat(inv.montant).toLocaleString('fr-FR')} €</td>
                            <td className="px-5 py-3" style={{ color: 'rgba(255,255,255,0.25)', fontSize: '12px', fontWeight: 300 }}>{inv.date_echeance}</td>
                            <td className="px-5 py-3">
                              {isPaid && <span className="px-2.5 py-1 rounded-full" style={{ background: 'rgba(74,222,128,0.08)', color: '#4ade80', border: '1px solid rgba(74,222,128,0.12)', fontSize: '10px', fontWeight: 300 }}>Payée</span>}
                              {late && <span className="px-2.5 py-1 rounded-full" style={{ background: 'rgba(248,113,113,0.08)', color: '#f87171', border: '1px solid rgba(248,113,113,0.12)', fontSize: '10px', fontWeight: 300 }}>+{days}j</span>}
                              {!late && !isPaid && <span className="px-2.5 py-1 rounded-full" style={{ background: 'rgba(250,204,21,0.08)', color: '#facc15', border: '1px solid rgba(250,204,21,0.12)', fontSize: '10px', fontWeight: 300 }}>En cours</span>}
                            </td>
                            <td className="px-5 py-3 flex gap-2">
                              {late && !isSent && (
                                <button onClick={() => hasMsg ? setExpandedId(expandedId === id ? null : id) : generateMessage(inv)} disabled={isGenerating}
                                  className="px-3 py-1 rounded-full"
                                  style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)', color: 'rgba(255,255,255,0.4)', fontSize: '10px', fontWeight: 300 }}>
                                  {isGenerating ? '...' : hasMsg ? (expandedId === id ? 'Masquer' : 'Voir') : 'Relancer'}
                                </button>
                              )}
                              {hasMsg && !isSent && (
                                <button onClick={() => sendEmail(inv)} disabled={isSending}
                                  className="px-3 py-1 rounded-full btn-g text-black"
                                  style={{ fontSize: '10px', fontWeight: 500 }}>
                                  {isSending ? '...' : 'Envoyer'}
                                </button>
                              )}
                              {isSent && <span style={{ color: '#4ade80', fontSize: '10px', fontWeight: 300 }}>✓ Envoyé</span>}
                            </td>
                          </tr>
                          {expandedId === id && hasMsg && (
                            <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.03)', background: 'rgba(0,0,0,0.3)' }}>
                              <td colSpan={6} className="px-5 py-4">
                                <textarea className="w-full p-3 rounded-xl resize-none outline-none"
                                  style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)', color: 'rgba(255,255,255,0.6)', fontWeight: 300, lineHeight: 1.7, fontSize: '12px' }}
                                  rows={5} value={messages[id]}
                                  onChange={(e) => setMessages(prev => ({ ...prev, [id]: e.target.value }))} />
                                <button onClick={() => navigator.clipboard.writeText(messages[id])}
                                  className="mt-2 px-3 py-1 rounded-full"
                                  style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)', color: 'rgba(255,255,255,0.3)', fontSize: '10px', fontWeight: 300 }}>
                                  Copier
                                </button>
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* PRICING */}
      <section id="pricing" className="py-32 px-6" style={{ background: '#030303' }}>
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-20">
            <p style={{ color: 'rgba(255,255,255,0.15)', fontSize: '10px', fontWeight: 300, letterSpacing: '0.2em', textTransform: 'uppercase', marginBottom: '20px' }}>Tarifs</p>
            <h2 style={{ fontSize: 'clamp(1.8rem,4vw,2.8rem)', fontWeight: 200, letterSpacing: '-0.02em', lineHeight: 1.2 }}>
              Investissez moins que<br />
              <span style={{ color: '#4ade80', fontWeight: 300 }}>ce que vous perdez</span> en retards
            </h2>
            <p className="mt-4 mx-auto" style={{ color: 'rgba(255,255,255,0.25)', fontSize: '0.95rem', fontWeight: 300, maxWidth: '360px', lineHeight: 1.8 }}>
              Commencez gratuitement. Évoluez quand vous êtes prêt.
            </p>
          </div>
          <div className="grid md:grid-cols-3 gap-5 items-center">
            {plans.map((plan) => (
              <div key={plan.name} className={`relative rounded-3xl p-8 transition-all duration-500 ${plan.popular ? 'scale-105' : ''}`}
                style={plan.popular
                  ? { background: 'linear-gradient(135deg,rgba(255,255,255,0.07) 0%,rgba(255,255,255,0.02) 100%)', border: '1px solid rgba(74,222,128,0.18)', boxShadow: '0 24px 60px rgba(0,0,0,0.5),0 0 40px rgba(74,222,128,0.05)' }
                  : { background: 'linear-gradient(135deg,rgba(255,255,255,0.025) 0%,rgba(255,255,255,0.01) 100%)', border: '1px solid rgba(255,255,255,0.05)' }
                }>
                {plan.popular && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full text-black"
                    style={{ background: 'linear-gradient(135deg,#4ade80,#22c55e)', fontSize: '9px', fontWeight: 500, letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                    Populaire
                  </div>
                )}
                <p style={{ color: 'rgba(255,255,255,0.25)', fontSize: '11px', fontWeight: 300, marginBottom: '4px' }}>{plan.name}</p>
                <p style={{ color: 'rgba(255,255,255,0.18)', fontSize: '11px', fontWeight: 300, marginBottom: '20px' }}>{plan.desc}</p>
                <div className="flex items-baseline gap-1 mb-6">
                  <span style={{ fontSize: '2.6rem', fontWeight: 200, letterSpacing: '-0.03em' }}>{plan.price}€</span>
                  <span style={{ color: 'rgba(255,255,255,0.2)', fontSize: '11px', fontWeight: 300 }}>{plan.period}</span>
                </div>
                <div className="mb-6" style={{ height: '1px', background: 'rgba(255,255,255,0.05)' }}></div>
                <ul className="space-y-2.5 mb-8">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-center gap-2.5" style={{ color: 'rgba(255,255,255,0.45)', fontSize: '13px', fontWeight: 300 }}>
                      <span style={{ color: '#4ade80', fontSize: '10px' }}>✓</span>{f}
                    </li>
                  ))}
                  {plan.excluded.map((f) => (
                    <li key={f} className="flex items-center gap-2.5" style={{ color: 'rgba(255,255,255,0.15)', fontSize: '13px', fontWeight: 300 }}>
                      <span style={{ fontSize: '10px' }}>✗</span>{f}
                    </li>
                  ))}
                </ul>
                <a href="/login" className="block text-center py-3 rounded-2xl text-sm transition-all duration-300"
                  style={plan.popular
                    ? { background: 'linear-gradient(135deg,#4ade80,#22c55e)', color: '#000', fontWeight: 500 }
                    : { background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)', color: 'rgba(255,255,255,0.35)', fontWeight: 300 }
                  }>
                  {plan.cta}
                </a>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="py-10 text-center" style={{ borderTop: '1px solid rgba(255,255,255,0.04)' }}>
        <p style={{ color: 'rgba(255,255,255,0.1)', fontSize: '11px', fontWeight: 300, letterSpacing: '0.06em' }}>
          © 2026 AI Cash Collector — Récupérez votre argent, automatiquement.
        </p>
      </footer>
    </div>
  )
}