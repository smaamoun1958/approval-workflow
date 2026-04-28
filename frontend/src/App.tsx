import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import Layout from './components/Layout'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import NewTransaction from './pages/NewTransaction'
import MyTransactions from './pages/MyTransactions'
import PendingApprovals from './pages/PendingApprovals'
import TransactionDetail from './pages/TransactionDetail'
import Notifications from './pages/Notifications'
import AdminUsers from './pages/AdminUsers'

function PrivateRoute({ children }: { children: React.ReactNode }) {
  const { token } = useAuth()
  return token ? <Layout>{children}</Layout> : <Navigate to="/login" replace />
}

function AppRoutes() {
  const { token } = useAuth()
  return (
    <Routes>
      <Route path="/login" element={token ? <Navigate to="/" replace /> : <Login />} />
      <Route path="/" element={<PrivateRoute><Dashboard /></PrivateRoute>} />
      <Route path="/new" element={<PrivateRoute><NewTransaction /></PrivateRoute>} />
      <Route path="/my-transactions" element={<PrivateRoute><MyTransactions /></PrivateRoute>} />
      <Route path="/pending-approvals" element={<PrivateRoute><PendingApprovals /></PrivateRoute>} />
      <Route path="/transactions/:id" element={<PrivateRoute><TransactionDetail /></PrivateRoute>} />
      <Route path="/notifications" element={<PrivateRoute><Notifications /></PrivateRoute>} />
      <Route path="/admin/users" element={<PrivateRoute><AdminUsers /></PrivateRoute>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  )
}
