import { useState, FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { transactionApi } from '../api/client'

const TYPES = [
  { value: 'expense_reimbursement', label: 'Expense Reimbursement' },
  { value: 'vendor_payment', label: 'Vendor Payment' },
  { value: 'purchase_order', label: 'Purchase Order' },
  { value: 'general_payment', label: 'General Payment' },
]

function getApprovalTier(amount: number): { label: string; color: string } | null {
  if (!amount || amount <= 0) return null
  if (amount < 500) return { label: 'Manager approval required', color: 'text-blue-600 bg-blue-50 border-blue-200' }
  if (amount < 5000) return { label: 'Manager → Director approval required', color: 'text-orange-600 bg-orange-50 border-orange-200' }
  return { label: 'Manager → Director → CFO approval required', color: 'text-purple-600 bg-purple-50 border-purple-200' }
}

export default function NewTransaction() {
  const navigate = useNavigate()
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [amount, setAmount] = useState('')
  const [type, setType] = useState('expense_reimbursement')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const tier = getApprovalTier(parseFloat(amount))

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    const amt = parseFloat(amount)
    if (isNaN(amt) || amt <= 0) {
      setError('Please enter a valid amount greater than 0')
      return
    }
    setLoading(true)
    try {
      const { data } = await transactionApi.create({ title, description, amount: amt, type })
      navigate(`/transactions/${data.id}`)
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail
      setError(msg ?? 'Failed to submit transaction')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-xl">
      <h2 className="text-2xl font-bold text-gray-900 mb-6">New Transaction</h2>

      <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow-sm p-8 space-y-5">
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
            {error}
          </div>
        )}

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Title</label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            maxLength={120}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            placeholder="e.g. Office supplies Q2"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            required
            rows={3}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-none"
            placeholder="Provide details about this transaction…"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
          <select
            value={type}
            onChange={(e) => setType(e.target.value)}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent bg-white"
          >
            {TYPES.map((t) => (
              <option key={t.value} value={t.value}>{t.label}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Amount (USD)</label>
          <input
            type="number"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
            min="0.01"
            step="0.01"
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            placeholder="0.00"
          />
          {tier && (
            <p className={`mt-2 text-xs font-medium px-3 py-1.5 rounded-md border ${tier.color}`}>
              {tier.label}
            </p>
          )}
        </div>

        <div className="pt-2">
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white font-medium py-2.5 rounded-lg text-sm transition-colors"
          >
            {loading ? 'Submitting…' : 'Submit for Approval'}
          </button>
        </div>
      </form>
    </div>
  )
}
