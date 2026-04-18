'use client'

import { useState } from 'react'
import { supabase } from '@/lib/supabase'

export default function Login() {
  const [isSignUp, setIsSignUp] = useState(false)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [form, setForm] = useState({
    email: '',
    password: '',
    fullName: '',
    company: '',
    senderEmail: '',
  })

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }))
  }

  const handleSubmit = async () => {
    setLoading(true)
    setMessage('')

    if (isSignUp) {
      const { error } = await supabase.auth.signUp({
        email: form.email,
        password: form.password,
        options: {
          data: {
            full_name: form.fullName,
            company: form.company,
            sender_email: form.senderEmail || form.email,
          }
        }
      })
      if (error) setMessage(error.message)
      else setMessage('Compte créé ! Vérifiez votre email.')
    } else {
      const { error } = await supabase.auth.signInWithPassword({
        email: form.email,
        password: form.password,
      })
      if (error) setMessage(error.message)
      else window.location.href = '/'
    }
    setLoading(false)
  }

  return (
    <div className="min-h-screen bg-black flex items-center justify-center px-6" style={{ fontFamily: "'Inter', system-ui, sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@200;300;400;500&display=swap');
        .input-field {
          background: rgba(255,255,255,0.03);
          border: 1px solid rgba(255,255,255,0.07);
          color: rgba(255,255,255,0.8);
          outline: none;
          transition: border-color 0.2s ease;
          font-weight: 300;
        }
        .input-field::placeholder { color: rgba(255,255,255,0.2); font-weight: 300; }
        .input-field:focus { border-color: rgba(74,222,128,0.3); }
        .btn-g { background: linear-gradient(135deg, #4ade80, #22c55e); transition: all 0.3s ease; }
        .btn-g:hover { transform: translateY(-1px); box-shadow: 0 8px 24px rgba(74,222,128,0.25); }
        .card {
          background: linear-gradient(135deg, rgba(255,255,255,0.05) 0%, rgba(255,255,255,0.02) 100%);
          border: 1px solid rgba(255,255,255,0.07);
          box-shadow: 0 32px 80px rgba(0,0,0,0.6), inset 0 1px 0 rgba(255,255,255,0.05);
          backdrop-filter: blur(20px);
        }
      `}</style>

      <div className="w-full max-w-sm">

        {/* Logo */}
        <div className="flex items-center justify-center gap-2 mb-10">
          <div className="w-1.5 h-1.5 bg-green-400 rounded-full" style={{ boxShadow: '0 0 8px rgba(74,222,128,0.9)' }}></div>
          <span className="text-white text-sm" style={{ fontWeight: 300, letterSpacing: '0.15em', textTransform: 'uppercase' }}>
            AI<span className="text-green-400 mx-1.5">·</span>Cash Collector
          </span>
        </div>

        {/* Card */}
        <div className="card rounded-3xl p-8">
          <h1 className="text-white mb-1" style={{ fontSize: '1.4rem', fontWeight: 200, letterSpacing: '-0.02em' }}>
            {isSignUp ? 'Créer un compte' : 'Connexion'}
          </h1>
          <p className="mb-8" style={{ color: 'rgba(255,255,255,0.25)', fontSize: '13px', fontWeight: 300 }}>
            {isSignUp ? 'Commencez à récupérer vos impayés.' : 'Bienvenue de retour.'}
          </p>

          <div className="space-y-3">
            {isSignUp && (
              <>
                <input
                  name="fullName"
                  type="text"
                  placeholder="Prénom et nom"
                  value={form.fullName}
                  onChange={handleChange}
                  className="input-field w-full px-4 py-3 rounded-xl text-sm"
                />
                <input
                  name="company"
                  type="text"
                  placeholder="Nom de votre entreprise"
                  value={form.company}
                  onChange={handleChange}
                  className="input-field w-full px-4 py-3 rounded-xl text-sm"
                />
                <input
                  name="senderEmail"
                  type="email"
                  placeholder="Email expéditeur (relances)"
                  value={form.senderEmail}
                  onChange={handleChange}
                  className="input-field w-full px-4 py-3 rounded-xl text-sm"
                />
                <p style={{ color: 'rgba(255,255,255,0.18)', fontSize: '11px', fontWeight: 300, paddingLeft: '4px' }}>
                  Les relances seront envoyées depuis cette adresse.
                </p>
              </>
            )}
            <input
              name="email"
              type="email"
              placeholder="Email"
              value={form.email}
              onChange={handleChange}
              className="input-field w-full px-4 py-3 rounded-xl text-sm"
            />
            <input
              name="password"
              type="password"
              placeholder="Mot de passe"
              value={form.password}
              onChange={handleChange}
              className="input-field w-full px-4 py-3 rounded-xl text-sm"
            />
          </div>

          {message && (
            <p className="mt-4 text-center" style={{ color: message.includes('Compte') ? '#4ade80' : '#f87171', fontSize: '13px', fontWeight: 300 }}>
              {message}
            </p>
          )}

          <button
            onClick={handleSubmit}
            disabled={loading}
            className="w-full mt-6 py-3 rounded-2xl text-black font-medium btn-g text-sm"
            style={{ opacity: loading ? 0.6 : 1 }}
          >
            {loading ? '...' : isSignUp ? 'Créer mon compte' : 'Se connecter'}
          </button>

          <div className="mt-6 text-center">
            <button
              onClick={() => { setIsSignUp(!isSignUp); setMessage('') }}
              style={{ color: 'rgba(255,255,255,0.25)', fontSize: '12px', fontWeight: 300, background: 'none', border: 'none', cursor: 'pointer' }}
            >
              {isSignUp ? 'Déjà un compte ? Se connecter' : "Pas encore de compte ? S'inscrire"}
            </button>
          </div>
        </div>

        <p className="text-center mt-8" style={{ color: 'rgba(255,255,255,0.1)', fontSize: '11px', fontWeight: 300 }}>
          © 2026 AI Cash Collector
        </p>
      </div>
    </div>
  )
}