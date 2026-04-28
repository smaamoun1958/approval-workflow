const express = require('express')
const { db, getFullTransaction, PUBLIC_USER_FIELDS } = require('../database')
const { authMiddleware } = require('../auth')

const router = express.Router()

function getRequiredRoles(amount) {
  if (amount < 500) return ['manager']
  if (amount < 5000) return ['manager', 'director']
  return ['manager', 'director', 'cfo']
}

function createNotification(userId, transactionId, message) {
  db.prepare(
    'INSERT INTO notifications (user_id, transaction_id, message) VALUES (?, ?, ?)'
  ).run(userId, transactionId, message)
}

router.post('/', authMiddleware, (req, res) => {
  const { title, description, amount, type } = req.body
  if (!title || !type || !amount) {
    return res.status(400).json({ detail: 'title, type and amount are required' })
  }
  if (amount <= 0) return res.status(400).json({ detail: 'Amount must be greater than 0' })

  const roles = getRequiredRoles(amount)

  const insert = db.prepare(`
    INSERT INTO transactions (title, description, amount, type, submitter_id, current_step, total_steps)
    VALUES (?, ?, ?, ?, ?, 1, ?)
  `)
  const { lastInsertRowid } = insert.run(title, description ?? '', amount, type, req.user.id, roles.length)
  const txId = lastInsertRowid

  const stepInsert = db.prepare(
    'INSERT INTO approval_steps (transaction_id, required_role, step_number) VALUES (?, ?, ?)'
  )
  roles.forEach((role, i) => stepInsert.run(txId, role, i + 1))

  const firstApprovers = db.prepare(
    `SELECT ${PUBLIC_USER_FIELDS} FROM users WHERE role = ? AND is_active = 1`
  ).all(roles[0])
  firstApprovers.forEach((u) =>
    createNotification(
      u.id, txId,
      `New transaction '${title}' ($${Number(amount).toLocaleString('en-US', { minimumFractionDigits: 2 })}) needs your approval`
    )
  )

  res.status(201).json(getFullTransaction(txId))
})

router.get('/stats', authMiddleware, (req, res) => {
  const isEmployee = req.user.role === 'employee'
  const whereMe = isEmployee ? 'AND submitter_id = ?' : ''
  const args = isEmployee ? [req.user.id] : []

  const pending = db.prepare(`SELECT COUNT(*) as c FROM transactions WHERE status='pending' ${whereMe}`).get(...args).c
  const approved = db.prepare(`SELECT COUNT(*) as c FROM transactions WHERE status='approved' ${whereMe}`).get(...args).c
  const rejected = db.prepare(`SELECT COUNT(*) as c FROM transactions WHERE status='rejected' ${whereMe}`).get(...args).c

  const spendArgs = isEmployee ? [req.user.id] : []
  const spendWhere = isEmployee ? 'AND submitter_id = ?' : ''
  const totalSpend = db.prepare(
    `SELECT COALESCE(SUM(amount),0) as s FROM transactions WHERE status='approved' ${spendWhere}`
  ).get(...spendArgs).s

  let pendingMyApproval = 0
  if (['manager', 'director', 'cfo', 'admin'].includes(req.user.role)) {
    pendingMyApproval = db.prepare(`
      SELECT COUNT(*) as c FROM approval_steps a
      JOIN transactions t ON t.id = a.transaction_id
      WHERE a.required_role = ? AND a.status = 'pending'
        AND t.current_step = a.step_number AND t.status = 'pending'
    `).get(req.user.role).c
  }

  res.json({ pending_count: pending, approved_count: approved, rejected_count: rejected, total_spend_approved: totalSpend, pending_my_approval: pendingMyApproval })
})

router.get('/pending-approvals', authMiddleware, (req, res) => {
  if (req.user.role === 'employee') return res.status(403).json({ detail: 'Not authorized' })

  const steps = db.prepare(`
    SELECT a.transaction_id FROM approval_steps a
    JOIN transactions t ON t.id = a.transaction_id
    WHERE a.required_role = ? AND a.status = 'pending'
      AND t.current_step = a.step_number AND t.status = 'pending'
  `).all(req.user.role)

  const ids = steps.map((s) => s.transaction_id)
  if (!ids.length) return res.json([])

  const placeholders = ids.map(() => '?').join(',')
  const rows = db.prepare(
    `SELECT id FROM transactions WHERE id IN (${placeholders}) ORDER BY created_at DESC`
  ).all(...ids)

  res.json(rows.map((r) => getFullTransaction(r.id)))
})

router.get('/', authMiddleware, (req, res) => {
  let query = 'SELECT id FROM transactions'
  const params = []
  const conditions = []

  if (req.user.role === 'employee') {
    conditions.push('submitter_id = ?')
    params.push(req.user.id)
  }
  if (req.query.status) {
    conditions.push('status = ?')
    params.push(req.query.status)
  }
  if (conditions.length) query += ' WHERE ' + conditions.join(' AND ')
  query += ' ORDER BY created_at DESC'

  const rows = db.prepare(query).all(...params)
  res.json(rows.map((r) => getFullTransaction(r.id)))
})

router.get('/:id', authMiddleware, (req, res) => {
  const t = getFullTransaction(Number(req.params.id))
  if (!t) return res.status(404).json({ detail: 'Transaction not found' })
  if (req.user.role === 'employee' && t.submitter_id !== req.user.id) {
    return res.status(403).json({ detail: 'Not authorized' })
  }
  res.json(t)
})

module.exports = { router, getRequiredRoles, createNotification }
