import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { notificationApi } from '../api/client'
import { useAuth } from '../contexts/AuthContext'
import type { Notification } from '../types'

export default function Notifications() {
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [loading, setLoading] = useState(true)
  const { refreshUnreadCount } = useAuth()
  const navigate = useNavigate()

  const load = () => {
    notificationApi
      .list()
      .then((r) => setNotifications(r.data))
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [])

  const handleMarkAll = async () => {
    await notificationApi.markAllRead()
    refreshUnreadCount()
    load()
  }

  const handleClick = async (n: Notification) => {
    if (!n.is_read) {
      await notificationApi.markRead(n.id)
      refreshUnreadCount()
      setNotifications((prev) =>
        prev.map((x) => (x.id === n.id ? { ...x, is_read: true } : x))
      )
    }
    navigate(`/transactions/${n.transaction_id}`)
  }

  const unread = notifications.filter((n) => !n.is_read).length

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Notifications</h2>
          {unread > 0 && (
            <p className="text-sm text-gray-500 mt-1">{unread} unread</p>
          )}
        </div>
        {unread > 0 && (
          <button
            onClick={handleMarkAll}
            className="text-indigo-600 hover:text-indigo-700 text-sm font-medium transition-colors"
          >
            Mark all as read
          </button>
        )}
      </div>

      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        {loading ? (
          <div className="px-6 py-10 text-center text-gray-400 text-sm">Loading…</div>
        ) : notifications.length === 0 ? (
          <div className="px-6 py-10 text-center text-gray-400 text-sm">No notifications yet</div>
        ) : (
          <ul className="divide-y divide-gray-50">
            {notifications.map((n) => (
              <li
                key={n.id}
                onClick={() => handleClick(n)}
                className={`px-6 py-4 cursor-pointer hover:bg-gray-50 transition-colors flex items-start gap-3 ${
                  !n.is_read ? 'bg-indigo-50/40' : ''
                }`}
              >
                {!n.is_read && (
                  <span className="w-2 h-2 rounded-full bg-indigo-500 mt-1.5 flex-shrink-0" />
                )}
                {n.is_read && <span className="w-2 flex-shrink-0" />}
                <div className="flex-1 min-w-0">
                  <p className={`text-sm ${!n.is_read ? 'font-medium text-gray-900' : 'text-gray-600'}`}>
                    {n.message}
                  </p>
                  <p className="text-xs text-gray-400 mt-0.5">
                    {new Date(n.created_at).toLocaleString()}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
