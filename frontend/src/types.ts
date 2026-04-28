export type UserRole = 'employee' | 'manager' | 'director' | 'cfo' | 'admin'
export type TransactionType =
  | 'expense_reimbursement'
  | 'vendor_payment'
  | 'purchase_order'
  | 'general_payment'
export type TransactionStatus = 'pending' | 'approved' | 'rejected'
export type ApprovalStatus = 'pending' | 'approved' | 'rejected'

export interface User {
  id: number
  username: string
  email: string
  full_name: string
  role: UserRole
  is_active: boolean
  created_at: string
}

export interface ApprovalStep {
  id: number
  step_number: number
  required_role: UserRole
  status: ApprovalStatus
  comment: string | null
  acted_at: string | null
  approver: User | null
}

export interface Transaction {
  id: number
  title: string
  description: string
  amount: number
  type: TransactionType
  status: TransactionStatus
  submitter_id: number
  submitter: User
  current_step: number
  total_steps: number
  created_at: string
  updated_at: string
  approval_steps: ApprovalStep[]
}

export interface Notification {
  id: number
  message: string
  is_read: boolean
  created_at: string
  transaction_id: number
}

export interface DashboardStats {
  pending_count: number
  approved_count: number
  rejected_count: number
  total_spend_approved: number
  pending_my_approval: number
}
