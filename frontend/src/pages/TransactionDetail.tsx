import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { transactionApi, approvalApi } from '../api/client'
import { useAuth } from '../contexts/AuthContext'
import StatusBadge from '../components/StatusBadge'
import type { Transaction } from '../types'

const ROLE_LABELS: Record<string, string> = {
  manager: 'Manager',
  director: 'Director',
  cfo: 'CFO',
  admin: 'Admin',
}

const TYPE_LABELS: Record<string, string> = {
  expense_reimbursement: 'Expense Reimbursement',
  vendor_payment: 'Vendor Payment',
  purchase_order: 'Purchase Order',
  general_payment: 'General Payment',
}

export default function TransactionDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { user, refreshUnreadCount } = useAuth()
  const [transaction, setTransaction] = useState<Transaction | null>(null)
  const [comment, setComment] = useState('')
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState(false)
  const [error, setError] = useState('')

  const load = () => {
    transactionApi.get(Number(id)).then((r) => {
      setTransaction(r.data)
      setLoading(false)
    })
  }

  useEffect(() => { load() }, [id])

  if (loading) return <div className="text-gray-400 text-sm">Loading…</div>
  if (!transaction) return <div className="text-red-500 text-sm">Transaction not found</div>

  const currentStep = transaction.approval_steps.find(
    (s) => s.step_number === transaction.current_step
  )
  const canAct =
    transaction.status === 'pending' &&
    currentStep?.required_role === user?.role &&
    user?.role !== 'employee'

  const handleAction = async (action: 'approve' | 'reject') => {
    setActionLoading(true)
    setError('')
    try {
      if (action === 'approve') await approvalApi.approve(transaction.id, comment)
      else await approvalApi.reject(transaction.id, comment)
      refreshUnreadCount()
      load()
      setComment('')
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail
      setError(msg ?? 'Action failed')
    } finally {
      setActionLoading(false)
    }
  }

  return (
    <div className="max-w-2xl space-y-6">
      <button
        onClick={() => navigate(-1)}
        className="text-sm text-gray-500 hover:text-gray-700 transition-colors"
      >
        ← Back
      </button>

      {/* Header */}
      <div className="bg-white rounded-xl shadow-sm p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-gray-900">{transaction.title}</h2>
            <p className="text-gray-500 text-sm mt-1">{transaction.description}</p>
          </div>
          <StatusBadge status={transaction.status} />
        </div>
        <div className="mt-4 grid grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-gray-400 text-xs uppercase tracking-wide">Amount</p>
            <p className="font-bold text-gray-900 text-lg mt-0.5">
              ${transaction.amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}
            </p>
          </div>
          <div>
            <p className="text-gray-400 text-xs uppercase tracking-wide">Type</p>
            <p className="text-gray-700 mt-0.5">{TYPE_LABELS[transaction.type]}</p>
          </div>
          <div>
            <p className="text-gray-400 text-xs uppercase tracking-wide">Submitted by</p>
            <p className="text-gray-700 mt-0.5">{transaction.submitter.full_name}</p>
          </div>
          <div>
            <p className="text-gray-400 text-xs uppercase tracking-wide">Date</p>
            <p className="text-gray-700 mt-0.5">{new Date(transaction.created_at).toLocaleString()}</p>
          </div>
        </div>
      </div>

      {/* Approval Chain */}
      <div className="bg-white rounded-xl shadow-sm p-6">
        <h3 className="font-semibold text-gray-900 mb-4">Approval Chain</h3>
        <div className="space-y-3">
          {transaction.approval_steps.map((step) => {
            const isActive = transaction.status === 'pending' && step.step_number === transaction.current_step
            return (
              <div
                key={step.id}
                className={`flex items-start gap-4 p-4 rounded-lg border ${
                  isActive
                    ? 'border-indigo-200 bg-indigo-50'
                    : step.status === 'approved'
                    ? 'border-green-200 bg-green-50'
                    : step.status === 'rejected'
                    ? 'border-red-200 bg-red-50'
                    : 'border-gray-100 bg-gray-50'
                }`}
              >
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 ${
                    step.status === 'approved'
                      ? 'bg-green-500 text-white'
                      : step.status === 'rejected'
                      ? 'bg-red-500 text-white'
                      : isActive
                      ? 'bg-indigo-500 text-white'
                      : 'bg-gray-300 text-white'
                  }`}
                >
                  {step.status === 'approved' ? '✓' : step.status === 'rejected' ? '✕' : step.step_number}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <p className="font-medium text-gray-900 text-sm">{ROLE_LABELS[step.required_role]}</p>
                    {isActive && (
                      <span className="text-xs text-indigo-600 font-medium">Awaiting action</span>
                    )}
                  </div>
                  {step.approver && (
                    <p className="text-xs text-gray-500 mt-0.5">
                      {step.status === 'approved' ? 'Approved' : 'Rejected'} by {step.approver.full_name}
                      {step.acted_at && ` · ${new Date(step.acted_at).toLocaleString()}`}
                    </p>
                  )}
                  {step.comment && (
                    <p className="text-xs text-gray-600 mt-1 italic">"{step.comment}"</p>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Action Panel */}
      {canAct && (
        <div className="bg-white rounded-xl shadow-sm p-6">
          <h3 className="font-semibold text-gray-900 mb-3">Your Action</h3>
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-2 rounded-lg text-sm mb-3">
              {error}
            </div>
          )}
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            rows={3}
            placeholder="Add a comment (optional)…"
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-none mb-4"
          />
          <div className="flex gap-3">
            <button
              onClick={() => handleAction('approve')}
              disabled={actionLoading}
              className="flex-1 bg-green-600 hover:bg-green-700 disabled:opacity-60 text-white font-medium py-2.5 rounded-lg text-sm transition-colors"
            >
              {actionLoading ? '…' : 'Approve'}
            </button>
            <button
              onClick={() => handleAction('reject')}
              disabled={actionLoading}
              className="flex-1 bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white font-medium py-2.5 rounded-lg text-sm transition-colors"
            >
              {actionLoading ? '…' : 'Reject'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
