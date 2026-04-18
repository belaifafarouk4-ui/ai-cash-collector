"use client"

import { useEffect, useRef } from "react"
import * as THREE from "three"

export function WebGLShader() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const sceneRef = useRef<{
    scene: THREE.Scene | null
    camera: THREE.OrthographicCamera | null
    renderer: THREE.WebGLRenderer | null
    mesh: THREE.Mesh | null
    uniforms: any
    animationId: number | null
  }>({
    scene: null,
    camera: null,
    renderer: null,
    mesh: null,
    uniforms: null,
    animationId: null,
  })

  useEffect(() => {
    if (!canvasRef.current) return
    const canvas = canvasRef.current
    const { current: refs } = sceneRef

    const vertexShader = `
      attribute vec3 position;
      void main() {
        gl_Position = vec4(position, 1.0);
      }
    `
    const fragmentShader = `
      precision highp float;
      uniform vec2 resolution;
      uniform float time;
      uniform float xScale;
      uniform float yScale;
      uniform float distortion;
      void main() {
        vec2 p = (gl_FragCoord.xy * 2.0 - resolution) / min(resolution.x, resolution.y);
        float d = length(p) * distortion;
        float rx = p.x * (1.0 + d);
        float gx = p.x;
        float bx = p.x * (1.0 - d);
        float r = 0.05 / abs(p.y + sin((rx + time) * xScale) * yScale);
        float g = 0.05 / abs(p.y + sin((gx + time) * xScale) * yScale);
        float b = 0.05 / abs(p.y + sin((bx + time) * xScale) * yScale);
        gl_FragColor = vec4(r, g, b, 1.0);
      }
    `

    refs.scene = new THREE.Scene()
    refs.renderer = new THREE.WebGLRenderer({ canvas })
    refs.renderer.setPixelRatio(window.devicePixelRatio)
    refs.renderer.setClearColor(new THREE.Color(0x000000))
    refs.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, -1)

    refs.uniforms = {
      resolution: { value: [window.innerWidth, window.innerHeight] },
      time: { value: 0.0 },
      xScale: { value: 1.0 },
      yScale: { value: 0.5 },
      distortion: { value: 0.05 },
    }

    const position = [-1,-1,0, 1,-1,0, -1,1,0, 1,-1,0, -1,1,0, 1,1,0]
    const positions = new THREE.BufferAttribute(new Float32Array(position), 3)
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute("position", positions)

    const material = new THREE.RawShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: refs.uniforms,
      side: THREE.DoubleSide,
    })

    refs.mesh = new THREE.Mesh(geometry, material)
    refs.scene.add(refs.mesh)

    const handleResize = () => {
      if (!refs.renderer || !refs.uniforms) return
      refs.renderer.setSize(window.innerWidth, window.innerHeight, false)
      refs.uniforms.resolution.value = [window.innerWidth, window.innerHeight]
    }
    handleResize()

    const animate = () => {
      if (refs.uniforms) refs.uniforms.time.value += 0.01
      if (refs.renderer && refs.scene && refs.camera) {
        refs.renderer.render(refs.scene, refs.camera)
      }
      refs.animationId = requestAnimationFrame(animate)
    }
    animate()
    window.addEventListener("resize", handleResize)

    return () => {
      if (refs.animationId) cancelAnimationFrame(refs.animationId)
      window.removeEventListener("resize", handleResize)
      if (refs.mesh) {
        refs.scene?.remove(refs.mesh)
        refs.mesh.geometry.dispose()
        if (refs.mesh.material instanceof THREE.Material) refs.mesh.material.dispose()
      }
      refs.renderer?.dispose()
    }
  }, [])

  return <canvas ref={canvasRef} className="fixed top-0 left-0 w-full h-full block" />
}
return (
    <div className="min-h-screen bg-black text-white font-sans">
      <nav className="fixed top-0 w-full z-50 border-b border-zinc-800/50 bg-black/70 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <span className="text-white font-bold text-lg tracking-tight">AI <span className="text-green-400">Cash</span> Collector</span>
          <div className="flex gap-3 items-center">
            <a href="/login" className="px-4 py-2 text-sm text-zinc-400 hover:text-white transition-colors">Se connecter</a>
            <a href="/login" className="px-5 py-2 text-sm bg-white hover:bg-zinc-100 text-black font-semibold rounded-full transition-all">S'inscrire</a>
          </div>
        </div>
      </nav>

      <section className="relative min-h-screen flex flex-col items-center justify-center overflow-hidden pt-24 pb-16">
        <WebGLHero />
        <div className="absolute inset-0 bg-black/60" />
        <div className="relative z-10 text-center px-6 max-w-5xl mx-auto w-full">
          <div className="inline-flex items-center gap-2 bg-white/10 border border-white/20 backdrop-blur-sm text-white text-xs px-4 py-2 rounded-full mb-8">
            <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></span>
            Relances automatiques · Propulsé par IA
          </div>
          <h1 className="text-6xl md:text-7xl font-extrabold tracking-tighter mb-6 leading-none">
            Vos clients tardent à payer.<br />
            <span className="text-green-400">Récupérez votre argent.</span><br />
            <span className="text-zinc-400">Automatiquement.</span>
          </h1>
          <p className="text-xl text-zinc-300 mb-10 max-w-2xl mx-auto leading-relaxed">
            Importez vos factures, détectez les retards et envoyez des relances générées par IA en un clic.
          </p>

          <div className="mt-8 w-full max-w-4xl mx-auto">
            <div className="border border-zinc-800/50 rounded-3xl overflow-hidden backdrop-blur-sm bg-black/40">
              <div className="p-6 border-b border-zinc-800/50 flex items-center justify-between">
                <div>
                  <h3 className="text-white font-semibold">Vos factures</h3>
                  <p className="text-zinc-500 text-sm">{invoices.length > 0 ? `${invoices.length} factures · ${lateInvoices.length} en retard · ${totalLate.toLocaleString('fr-FR')} € à récupérer` : 'Importez un CSV pour commencer'}</p>
                </div>
                <div className="flex gap-3">
                  {invoices.length > 0 && (
                    <button onClick={saveToSupabase} disabled={loading} className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-white rounded-full text-sm transition">
                      {loading ? 'Sauvegarde...' : 'Sauvegarder'}
                    </button>
                  )}
                  <label className="cursor-pointer px-4 py-2 bg-green-400 hover:bg-green-300 text-black font-bold rounded-full text-sm transition-all">
                    + Importer CSV
                    <input type="file" accept=".csv" onChange={handleFile} className="hidden" />
                  </label>
                </div>
              </div>

              {invoices.length === 0 ? (
                <div className="py-20 text-center">
                  <p className="text-zinc-600 text-4xl mb-4">📄</p>
                  <p className="text-zinc-500 text-sm">Aucune facture · Importez un fichier CSV pour commencer</p>
                  <p className="text-zinc-600 text-xs mt-2">Format : numero_facture, client, email, montant, date_echeance, statut</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-zinc-900/50 text-zinc-500">
                      <tr>
                        <th className="p-4 text-left">N° Facture</th>
                        <th className="p-4 text-left">Client</th>
                        <th className="p-4 text-left">Montant</th>
                        <th className="p-4 text-left">Échéance</th>
                        <th className="p-4 text-left">Statut</th>
                        <th className="p-4 text-left">Action</th>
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
                            <tr className="border-t border-zinc-800/50 hover:bg-zinc-900/30">
                              <td className="p-4 font-mono text-zinc-400 text-xs">{inv.numero_facture}</td>
                              <td className="p-4 font-medium text-white">{inv.client}</td>
                              <td className="p-4 font-bold text-white">{parseFloat(inv.montant).toLocaleString('fr-FR')} €</td>
                              <td className="p-4 text-zinc-400">{inv.date_echeance}</td>
                              <td className="p-4">
                                {isPaid && <span className="bg-green-500/20 text-green-400 px-3 py-1 rounded-full text-xs font-medium">Payée</span>}
                                {late && <span className="bg-red-500/20 text-red-400 px-3 py-1 rounded-full text-xs font-medium">+{days}j</span>}
                                {!late && !isPaid && <span className="bg-yellow-500/20 text-yellow-400 px-3 py-1 rounded-full text-xs font-medium">En cours</span>}
                              </td>
                              <td className="p-4 flex gap-2">
                                {late && !isSent && (
                                  <button onClick={() => hasMsg ? setExpandedId(expandedId === id ? null : id) : generateMessage(inv)} disabled={isGenerating} className="px-4 py-1.5 bg-zinc-700 hover:bg-zinc-600 text-white rounded-full text-xs transition">
                                    {isGenerating ? '...' : hasMsg ? (expandedId === id ? 'Masquer' : 'Voir') : 'Relancer'}
                                  </button>
                                )}
                                {hasMsg && !isSent && (
                                  <button onClick={() => sendEmail(inv)} disabled={isSending} className="px-4 py-1.5 bg-green-500 hover:bg-green-400 text-black font-bold rounded-full text-xs transition">
                                    {isSending ? '...' : 'Envoyer'}
                                  </button>
                                )}
                                {isSent && <span className="text-green-400 text-xs font-medium">✓ Envoyé</span>}
                              </td>
                            </tr>
                            {expandedId === id && hasMsg && (
                              <tr className="border-t border-zinc-800/50 bg-zinc-900/30">
                                <td colSpan={6} className="p-4">
                                  <textarea className="w-full bg-zinc-800 text-white text-sm p-3 border border-zinc-700 rounded-xl" rows={6} value={messages[id]} onChange={(e) => setMessages(prev => ({ ...prev, [id]: e.target.value }))} />
                                  <button onClick={() => navigator.clipboard.writeText(messages[id])} className="mt-2 text-xs bg-zinc-700 hover:bg-zinc-600 px-3 py-1.5 rounded-full transition">Copier</button>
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
        </div>
      </section>

      <section id="pricing" className="py-32 px-6 bg-zinc-950">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-20">
            <h2 className="text-5xl font-extrabold tracking-tight mb-4">
              Investissez moins que<br />
              <span className="text-green-400">ce que vous perdez</span> en retards
            </h2>
            <p className="text-zinc-400 text-xl max-w-2xl mx-auto">Commencez gratuitement. Passez à la vitesse supérieure quand vous êtes prêt.</p>
          </div>
          <div className="grid md:grid-cols-3 gap-6 items-center">
            {plans.map((plan) => (
              <div key={plan.name} className={plan.popular ? 'relative rounded-3xl p-8 border bg-white text-black border-white scale-105 shadow-2xl' : 'relative rounded-3xl p-8 border bg-zinc-900 border-zinc-800 text-white hover:border-zinc-600 transition-all'}>
                {plan.popular && (
                  <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-green-400 text-black text-xs font-bold px-4 py-1.5 rounded-full">★ POPULAIRE</div>
                )}
                <div className="mb-6">
                  <p className={plan.popular ? 'text-sm font-semibold mb-1 text-zinc-500' : 'text-sm font-semibold mb-1 text-zinc-400'}>{plan.name}</p>
                  <p className={plan.popular ? 'text-sm mb-4 text-zinc-600' : 'text-sm mb-4 text-zinc-500'}>{plan.desc}</p>
                  <div className="flex items-baseline gap-1">
                    <span className="text-5xl font-black">{plan.price}€</span>
                    <span className="text-sm text-zinc-500">{plan.period}</span>
                  </div>
                </div>
                <div className={plan.popular ? 'h-px mb-6 bg-zinc-200' : 'h-px mb-6 bg-zinc-800'}></div>
                <ul className="space-y-3 mb-8">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-center gap-3 text-sm"><span className="text-green-500 font-bold">✓</span>{f}</li>
                  ))}
                  {plan.excluded.map((f) => (
                    <li key={f} className={plan.popular ? 'flex items-center gap-3 text-sm text-zinc-400' : 'flex items-center gap-3 text-sm text-zinc-600'}><span>✗</span>{f}</li>
                  ))}
                </ul>
                <a href="/login" className={plan.popular ? 'block text-center py-3.5 rounded-2xl text-sm font-bold bg-black hover:bg-zinc-800 text-white transition-all' : 'block text-center py-3.5 rounded-2xl text-sm font-bold bg-white/10 hover:bg-white/20 text-white border border-white/10 transition-all'}>
                  {plan.cta}
                </a>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="border-t border-zinc-900 py-10 text-center">
        <p className="text-zinc-600 text-sm">© 2026 AI Cash Collector — Récupérez votre argent, automatiquement.</p>
      </footer>
    </div>
  )
}