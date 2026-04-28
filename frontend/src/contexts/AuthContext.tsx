import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import type { ReactNode } from 'react'
import { authApi, notificationApi } from '../api/client'
import type { User } from '../types'

interface AuthContextType {
  user: User | null
  token: string | null
  login: (username: string, password: string) => Promise<void>
  logout: () => void
  unreadCount: number
  refreshUnreadCount: () => void
}

const AuthContext = createContext<AuthContextType | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    const stored = localStorage.getItem('user')
    return stored ? JSON.parse(stored) : null
  })
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('token'))
  const [unreadCount, setUnreadCount] = useState(0)

  const refreshUnreadCount = useCallback(async () => {
    if (!localStorage.getItem('token')) return
    try {
      const { data } = await notificationApi.unreadCount()
      setUnreadCount(data.count)
    } catch {
      // ignore
    }
  }, [])

  useEffect(() => {
    if (token) refreshUnreadCount()
  }, [token, refreshUnreadCount])

  useEffect(() => {
    if (!token) return
    const interval = setInterval(refreshUnreadCount, 30_000)
    return () => clearInterval(interval)
  }, [token, refreshUnreadCount])

  const login = async (username: string, password: string) => {
    const { data } = await authApi.login(username, password)
    localStorage.setItem('token', data.access_token)
    localStorage.setItem('user', JSON.stringify(data.user))
    setToken(data.access_token)
    setUser(data.user)
  }

  const logout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    setToken(null)
    setUser(null)
    setUnreadCount(0)
  }

  return (
    <AuthContext.Provider value={{ user, token, login, logout, unreadCount, refreshUnreadCount }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
