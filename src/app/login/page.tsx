'use client'

import { useState } from 'react'
import { supabase } from '@/lib/supabase'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isSignUp, setIsSignUp] = useState(false)
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async () => {
    setLoading(true)
    setMessage('')

    if (isSignUp) {
      const { error } = await supabase.auth.signUp({ email, password })
      if (error) setMessage('Erreur : ' + error.message)
      else setMessage('Compte créé ! Vérifie ton email.')
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) setMessage('Erreur : ' + error.message)
      else window.location.href = '/'
    }
    setLoading(false)
  }

  return (
    <main className="min-h-screen flex items-center justify-center">
      <div className="w-full max-w-sm p-8 border rounded-lg">
        <h1 className="text-2xl font-bold mb-2">AI Cash Collector</h1>
        <p className="text-gray-500 mb-6">{isSignUp ? 'Créer un compte' : 'Se connecter'}</p>

        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full border p-2 rounded mb-3"
        />
        <input
          type="password"
          placeholder="Mot de passe"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full border p-2 rounded mb-4"
        />

        {message && <p className="text-sm mb-4 text-red-500">{message}</p>}

        <button
          onClick={handleSubmit}
          disabled={loading}
          className="w-full bg-green-500 text-white py-2 rounded mb-4"
        >
          {loading ? '...' : isSignUp ? 'Créer le compte' : 'Se connecter'}
        </button>

        <p className="text-sm text-center text-gray-500">
          {isSignUp ? 'Déjà un compte ?' : 'Pas encore de compte ?'}{' '}
          <button onClick={() => setIsSignUp(!isSignUp)} className="text-green-500 underline">
            {isSignUp ? 'Se connecter' : "S'inscrire"}
          </button>
        </p>
      </div>
    </main>
  )
}