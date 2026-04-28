const express = require('express')
const bcrypt = require('bcryptjs')
const { db, PUBLIC_USER_FIELDS } = require('../database')
const { authMiddleware } = require('../auth')

const router = express.Router()

function requireAdmin(req, res, next) {
  if (req.user.role !== 'admin') return res.status(403).json({ detail: 'Admin access required' })
  next()
}

router.get('/', authMiddleware, requireAdmin, (_req, res) => {
  res.json(db.prepare(`SELECT ${PUBLIC_USER_FIELDS} FROM users ORDER BY created_at`).all())
})

router.post('/', authMiddleware, requireAdmin, (req, res) => {
  const { username, email, full_name, role, password } = req.body
  if (!username || !email || !full_name || !role || !password) {
    return res.status(400).json({ detail: 'All fields required' })
  }
  if (db.prepare('SELECT id FROM users WHERE username=?').get(username)) {
    return res.status(400).json({ detail: 'Username already exists' })
  }
  if (db.prepare('SELECT id FROM users WHERE email=?').get(email)) {
    return res.status(400).json({ detail: 'Email already exists' })
  }
  const { lastInsertRowid } = db.prepare(
    'INSERT INTO users (username, email, full_name, role, password_hash) VALUES (?,?,?,?,?)'
  ).run(username, email, full_name, role, bcrypt.hashSync(password, 10))
  res.status(201).json(
    db.prepare(`SELECT ${PUBLIC_USER_FIELDS} FROM users WHERE id=?`).get(lastInsertRowid)
  )
})

router.put('/:id', authMiddleware, requireAdmin, (req, res) => {
  const id = Number(req.params.id)
  const user = db.prepare(`SELECT ${PUBLIC_USER_FIELDS} FROM users WHERE id=?`).get(id)
  if (!user) return res.status(404).json({ detail: 'User not found' })

  const { email, full_name, role, is_active, password } = req.body
  if (email !== undefined) db.prepare('UPDATE users SET email=? WHERE id=?').run(email, id)
  if (full_name !== undefined) db.prepare('UPDATE users SET full_name=? WHERE id=?').run(full_name, id)
  if (role !== undefined) db.prepare('UPDATE users SET role=? WHERE id=?').run(role, id)
  if (is_active !== undefined) db.prepare('UPDATE users SET is_active=? WHERE id=?').run(is_active ? 1 : 0, id)
  if (password) db.prepare('UPDATE users SET password_hash=? WHERE id=?').run(bcrypt.hashSync(password, 10), id)

  res.json(db.prepare(`SELECT ${PUBLIC_USER_FIELDS} FROM users WHERE id=?`).get(id))
})

module.exports = router
