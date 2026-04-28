import axios from 'axios'
import type { Transaction, Notification, DashboardStats, User } from '../types'

const api = axios.create({ baseURL: '/api' })

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (r) => r,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      window.location.href = '/login'
    }
    return Promise.reject(err)
  },
)

export const authApi = {
  login: (username: string, password: string) => {
    const form = new URLSearchParams()
    form.append('username', username)
    form.append('password', password)
    return api.post('/auth/token', form)
  },
  me: () => api.get('/auth/me'),
}

export const transactionApi = {
  create: (data: { title: string; description: string; amount: number; type: string }) =>
    api.post<Transaction>('/transactions/', data),
  list: (status?: string) =>
    api.get<Transaction[]>('/transactions/', { params: status ? { status } : {} }),
  get: (id: number) => api.get<Transaction>(`/transactions/${id}`),
  pendingApprovals: () => api.get<Transaction[]>('/transactions/pending-approvals'),
  stats: () => api.get<DashboardStats>('/transactions/stats'),
}

export const approvalApi = {
  approve: (id: number, comment?: string) =>
    api.post(`/approvals/${id}/approve`, { comment }),
  reject: (id: number, comment?: string) =>
    api.post(`/approvals/${id}/reject`, { comment }),
}

export const notificationApi = {
  list: () => api.get<Notification[]>('/notifications/'),
  unreadCount: () => api.get<{ count: number }>('/notifications/unread-count'),
  markRead: (id: number) => api.put(`/notifications/${id}/read`),
  markAllRead: () => api.put('/notifications/read-all/all'),
}

export const userApi = {
  list: () => api.get<User[]>('/users/'),
  create: (data: {
    username: string
    email: string
    full_name: string
    role: string
    password: string
  }) => api.post<User>('/users/', data),
  update: (
    id: number,
    data: Partial<{ email: string; full_name: string; role: string; is_active: boolean; password: string }>,
  ) => api.put<User>(`/users/${id}`, data),
}

export default api
