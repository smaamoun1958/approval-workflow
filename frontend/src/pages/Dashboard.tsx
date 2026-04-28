import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { transactionApi } from '../api/client'
import { useAuth } from '../contexts/AuthContext'
import StatusBadge from '../components/StatusBadge'
import type { DashboardStats, Transaction } from '../types'

function StatCard({ label, value, sub }: { label: string; value: string | number; sub?: string }) {
  return (
    <div className="bg-white rounded-xl shadow-sm p-6">
      <p className="text-sm text-gray-500">{label}</p>
      <p className="text-3xl font-bold text-gray-900 mt-1">{value}</p>
      {sub && <p className="text-xs text-gray-400 mt-1">{sub}</p>}
    </div>
  )
}

export default function Dashboard() {
  const { user } = useAuth()
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [recent, setRecent] = useState<Transaction[]>([])

  useEffect(() => {
    transactionApi.stats().then((r) => setStats(r.data))
    transactionApi.list().then((r) => setRecent(r.data.slice(0, 5)))
  }, [])

  const canApprove = user && ['manager', 'director', 'cfo', 'admin'].includes(user.role)

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Dashboard</h2>
        <p className="text-gray-500 text-sm mt-1">Welcome back, {user?.full_name}</p>
      </div>

      {stats && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="Pending" value={stats.pending_count} sub="awaiting approval" />
          <StatCard label="Approved" value={stats.approved_count} />
          <StatCard label="Rejected" value={stats.rejected_count} />
          <StatCard
            label="Total Approved Spend"
            value={`$${stats.total_spend_approved.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
          />
        </div>
      )}

      {canApprove && stats && stats.pending_my_approval > 0 && (
        <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-5 flex items-center justify-between">
          <div>
            <p className="font-semibold text-indigo-900">
              {stats.pending_my_approval} transaction{stats.pending_my_approval > 1 ? 's' : ''} waiting for your approval
            </p>
            <p className="text-indigo-600 text-sm mt-0.5">Review and take action</p>
          </div>
          <Link
            to="/pending-approvals"
            className="bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
          >
            Review
          </Link>
        </div>
      )}

      <div className="bg-white rounded-xl shadow-sm">
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
          <h3 className="font-semibold text-gray-900">Recent Transactions</h3>
          <Link to="/my-transactions" className="text-indigo-600 hover:text-indigo-700 text-sm">
            View all
          </Link>
        </div>
        {recent.length === 0 ? (
          <div className="px-6 py-10 text-center text-gray-400 text-sm">No transactions yet</div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-gray-500 uppercase tracking-wide border-b border-gray-100">
                <th className="px-6 py-3">Title</th>
                <th className="px-6 py-3">Amount</th>
                <th className="px-6 py-3">Type</th>
                <th className="px-6 py-3">Status</th>
                <th className="px-6 py-3">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {recent.map((t) => (
                <tr key={t.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4">
                    <Link to={`/transactions/${t.id}`} className="text-indigo-600 hover:underline font-medium">
                      {t.title}
                    </Link>
                  </td>
                  <td className="px-6 py-4 text-gray-700">
                    ${t.amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </td>
                  <td className="px-6 py-4 text-gray-500 capitalize">
                    {t.type.replace(/_/g, ' ')}
                  </td>
                  <td className="px-6 py-4">
                    <StatusBadge status={t.status} />
                  </td>
                  <td className="px-6 py-4 text-gray-400">
                    {new Date(t.created_at).toLocaleDateString()}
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
