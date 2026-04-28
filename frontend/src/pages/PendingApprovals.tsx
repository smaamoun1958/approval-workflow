import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { transactionApi } from '../api/client'
import type { Transaction } from '../types'

export default function PendingApprovals() {
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    transactionApi
      .pendingApprovals()
      .then((r) => setTransactions(r.data))
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Pending Approvals</h2>
        <p className="text-gray-500 text-sm mt-1">Transactions waiting for your action</p>
      </div>

      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        {loading ? (
          <div className="px-6 py-10 text-center text-gray-400 text-sm">Loading…</div>
        ) : transactions.length === 0 ? (
          <div className="px-6 py-10 text-center">
            <p className="text-gray-400 text-sm">No transactions pending your approval</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-gray-500 uppercase tracking-wide border-b border-gray-100">
                <th className="px-6 py-3">Title</th>
                <th className="px-6 py-3">Submitted by</th>
                <th className="px-6 py-3">Amount</th>
                <th className="px-6 py-3">Type</th>
                <th className="px-6 py-3">Step</th>
                <th className="px-6 py-3">Submitted</th>
                <th className="px-6 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {transactions.map((t) => (
                <tr key={t.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4 font-medium text-gray-900">{t.title}</td>
                  <td className="px-6 py-4 text-gray-600">{t.submitter.full_name}</td>
                  <td className="px-6 py-4 text-gray-700 font-semibold">
                    ${t.amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </td>
                  <td className="px-6 py-4 text-gray-500 capitalize">
                    {t.type.replace(/_/g, ' ')}
                  </td>
                  <td className="px-6 py-4 text-gray-500">
                    {t.current_step} of {t.total_steps}
                  </td>
                  <td className="px-6 py-4 text-gray-400">
                    {new Date(t.created_at).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4">
                    <Link
                      to={`/transactions/${t.id}`}
                      className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium px-3 py-1.5 rounded-lg transition-colors"
                    >
                      Review
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
