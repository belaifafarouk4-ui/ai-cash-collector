'use client'

import { useState } from 'react'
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

export default function Home() {
  const [invoices, setInvoices] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [generatingId, setGeneratingId] = useState<string | null>(null)
  const [sendingId, setSendingId] = useState<string | null>(null)
  const [messages, setMessages] = useState<Record<string, string>>({})
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [sentIds, setSentIds] = useState<string[]>([])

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

  return (
    <main className="p-8 max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold mb-2">AI Cash Collector</h1>
      <p className="text-gray-500 mb-6">Récupérez vos factures impayées automatiquement</p>

      <input type="file" accept=".csv" onChange={handleFile} className="mb-4" />

      {invoices.length > 0 && (
        <>
          <div className="grid grid-cols-3 gap-4 mb-6">
            <div className="bg-gray-100 rounded p-4">
              <p className="text-sm text-gray-500">Total factures</p>
              <p className="text-2xl font-bold">{invoices.length}</p>
            </div>
            <div className="bg-red-50 rounded p-4">
              <p className="text-sm text-gray-500">En retard</p>
              <p className="text-2xl font-bold text-red-500">{lateInvoices.length}</p>
            </div>
            <div className="bg-orange-50 rounded p-4">
              <p className="text-sm text-gray-500">Montant à récupérer</p>
              <p className="text-2xl font-bold text-orange-500">{totalLate.toLocaleString('fr-FR')} €</p>
            </div>
          </div>

          <p className="mb-2 text-gray-600">{message}</p>
          <button onClick={saveToSupabase} disabled={loading} className="bg-green-500 text-white px-4 py-2 rounded mb-6">
            {loading ? 'Sauvegarde...' : 'Sauvegarder dans Supabase'}
          </button>

          <table className="w-full border text-sm">
            <thead className="bg-gray-100">
              <tr>
                <th className="p-2 text-left">N° Facture</th>
                <th className="p-2 text-left">Client</th>
                <th className="p-2 text-left">Montant</th>
                <th className="p-2 text-left">Échéance</th>
                <th className="p-2 text-left">Statut</th>
                <th className="p-2 text-left">Action</th>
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
                  <>
                    <tr key={i} className="border-t">
                      <td className="p-2">{inv.numero_facture}</td>
                      <td className="p-2">{inv.client}</td>
                      <td className="p-2 font-medium">{parseFloat(inv.montant).toLocaleString('fr-FR')} €</td>
                      <td className="p-2">{inv.date_echeance}</td>
                      <td className="p-2">
                        {isPaid && <span className="bg-green-100 text-green-700 px-2 py-1 rounded text-xs">Payée</span>}
                        {late && <span className="bg-red-100 text-red-700 px-2 py-1 rounded text-xs">+{days}j</span>}
                        {!late && !isPaid && <span className="bg-orange-100 text-orange-700 px-2 py-1 rounded text-xs">En cours</span>}
                      </td>
                      <td className="p-2 flex gap-2">
                        {late && !isSent && (
                          <button
                            onClick={() => hasMsg ? setExpandedId(expandedId === id ? null : id) : generateMessage(inv)}
                            disabled={isGenerating}
                            className="bg-blue-500 text-white px-3 py-1 rounded text-xs"
                          >
                            {isGenerating ? '...' : hasMsg ? (expandedId === id ? 'Masquer' : 'Voir') : 'Relancer'}
                          </button>
                        )}
                        {hasMsg && !isSent && (
                          <button
                            onClick={() => sendEmail(inv)}
                            disabled={isSending}
                            className="bg-purple-500 text-white px-3 py-1 rounded text-xs"
                          >
                            {isSending ? 'Envoi...' : 'Envoyer'}
                          </button>
                        )}
                        {isSent && <span className="text-green-600 text-xs font-medium">✓ Envoyé</span>}
                      </td>
                    </tr>
                    {expandedId === id && hasMsg && (
                      <tr className="bg-gray-50">
                        <td colSpan={6} className="p-4">
                          <textarea
                            className="w-full text-sm p-2 border rounded"
                            rows={6}
                            value={messages[id]}
                            onChange={(e) => setMessages(prev => ({ ...prev, [id]: e.target.value }))}
                          />
                          <button
                            onClick={() => navigator.clipboard.writeText(messages[id])}
                            className="mt-2 text-xs bg-gray-200 px-3 py-1 rounded"
                          >
                            Copier
                          </button>
                        </td>
                      </tr>
                    )}
                  </>
                )
              })}
            </tbody>
          </table>
        </>
      )}
    </main>
  )
}