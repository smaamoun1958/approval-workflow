import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'

const navItems = [
  { to: '/', label: 'Dashboard', icon: '◼', roles: ['employee', 'manager', 'director', 'cfo', 'admin'] },
  { to: '/new', label: 'New Transaction', icon: '+', roles: ['employee', 'manager', 'director', 'cfo', 'admin'] },
  { to: '/my-transactions', label: 'My Transactions', icon: '≡', roles: ['employee', 'manager', 'director', 'cfo', 'admin'] },
  { to: '/pending-approvals', label: 'Pending Approvals', icon: '✓', roles: ['manager', 'director', 'cfo', 'admin'] },
  { to: '/notifications', label: 'Notifications', icon: '🔔', roles: ['employee', 'manager', 'director', 'cfo', 'admin'] },
  { to: '/admin/users', label: 'Users', icon: '👥', roles: ['admin'] },
]

export default function Layout({ children }: { children: React.ReactNode }) {
  const { user, logout, unreadCount } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <div className="flex h-screen bg-gray-100">
      {/* Sidebar */}
      <aside className="w-56 bg-slate-900 flex flex-col flex-shrink-0">
        <div className="px-6 py-5 border-b border-slate-700">
          <h1 className="text-white font-bold text-lg leading-tight">Approval<br />Workflow</h1>
        </div>
        <nav className="flex-1 px-3 py-4 space-y-1">
          {navItems
            .filter((item) => item.roles.includes(user?.role ?? ''))
            .map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`
                }
              >
                <span className="w-4 text-center text-xs">{item.icon}</span>
                <span>{item.label}</span>
                {item.to === '/notifications' && unreadCount > 0 && (
                  <span className="ml-auto bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </NavLink>
            ))}
        </nav>
        <div className="px-4 py-4 border-t border-slate-700">
          <div className="text-slate-400 text-xs mb-1 truncate">{user?.full_name}</div>
          <div className="text-slate-500 text-xs capitalize mb-3">{user?.role}</div>
          <button
            onClick={handleLogout}
            className="w-full text-left text-slate-400 hover:text-white text-xs transition-colors"
          >
            Sign out
          </button>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 overflow-auto">
        <div className="max-w-6xl mx-auto px-6 py-8">{children}</div>
      </main>
    </div>
  )
}
