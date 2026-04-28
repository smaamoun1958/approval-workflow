const express = require('express')
const { db, getFullTransaction } = require('../database')
const { authMiddleware } = require('../auth')
const { createNotification } = require('./transactions')

const router = express.Router()

router.post('/:id/approve', authMiddleware, (req, res) => {
  const txId = Number(req.params.id)
  const t = db.prepare('SELECT * FROM transactions WHERE id = ?').get(txId)
  if (!t) return res.status(404).json({ detail: 'Transaction not found' })
  if (t.status !== 'pending') return res.status(400).json({ detail: 'Transaction is not awaiting approval' })

  const step = db.prepare(
    'SELECT * FROM approval_steps WHERE transaction_id = ? AND step_number = ?'
  ).get(txId, t.current_step)

  if (step.required_role !== req.user.role && req.user.role !== 'admin') {
    return res.status(403).json({ detail: 'You are not authorized to approve this step' })
  }

  db.prepare(
    'UPDATE approval_steps SET approver_id=?, status=\'approved\', comment=?, acted_at=datetime(\'now\') WHERE id=?'
  ).run(req.user.id, req.body.comment ?? null, step.id)

  const fmt = (n) => `$${Number(n).toLocaleString('en-US', { minimumFractionDigits: 2 })}`

  if (t.current_step >= t.total_steps) {
    db.prepare("UPDATE transactions SET status='approved', updated_at=datetime('now') WHERE id=?").run(txId)
    createNotification(t.submitter_id, txId, `Your transaction '${t.title}' (${fmt(t.amount)}) has been fully approved!`)
  } else {
    const nextStep = t.current_step + 1
    db.prepare("UPDATE transactions SET current_step=?, updated_at=datetime('now') WHERE id=?").run(nextStep, txId)
    const ns = db.prepare('SELECT * FROM approval_steps WHERE transaction_id=? AND step_number=?').get(txId, nextStep)
    const nextApprovers = db.prepare('SELECT id FROM users WHERE role=? AND is_active=1').all(ns.required_role)
    nextApprovers.forEach((u) =>
      createNotification(u.id, txId, `Transaction '${t.title}' (${fmt(t.amount)}) needs your approval`)
    )
  }

  res.json(getFullTransaction(txId))
})

router.post('/:id/reject', authMiddleware, (req, res) => {
  const txId = Number(req.params.id)
  const t = db.prepare('SELECT * FROM transactions WHERE id = ?').get(txId)
  if (!t) return res.status(404).json({ detail: 'Transaction not found' })
  if (t.status !== 'pending') return res.status(400).json({ detail: 'Transaction is not awaiting approval' })

  const step = db.prepare(
    'SELECT * FROM approval_steps WHERE transaction_id = ? AND step_number = ?'
  ).get(txId, t.current_step)

  if (step.required_role !== req.user.role && req.user.role !== 'admin') {
    return res.status(403).json({ detail: 'You are not authorized to reject this step' })
  }

  db.prepare(
    'UPDATE approval_steps SET approver_id=?, status=\'rejected\', comment=?, acted_at=datetime(\'now\') WHERE id=?'
  ).run(req.user.id, req.body.comment ?? null, step.id)

  db.prepare("UPDATE transactions SET status='rejected', updated_at=datetime('now') WHERE id=?").run(txId)

  const fmt = (n) => `$${Number(n).toLocaleString('en-US', { minimumFractionDigits: 2 })}`
  createNotification(
    t.submitter_id, txId,
    `Your transaction '${t.title}' (${fmt(t.amount)}) was rejected by ${req.user.full_name}`
  )

  res.json(getFullTransaction(txId))
})

module.exports = router
