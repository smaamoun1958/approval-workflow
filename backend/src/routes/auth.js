const express = require('express')
const bcrypt = require('bcryptjs')
const { db, PUBLIC_USER_FIELDS } = require('../database')
const { createToken, authMiddleware } = require('../auth')

const router = express.Router()

router.post('/token', (req, res) => {
  const { username, password } = req.body
  if (!username || !password) {
    return res.status(400).json({ detail: 'Username and password required' })
  }
  const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username)
  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    return res.status(401).json({ detail: 'Incorrect username or password' })
  }
  if (!user.is_active) {
    return res.status(400).json({ detail: 'Account is deactivated' })
  }
  const token = createToken(user.username)
  const { password_hash: _, ...safeUser } = user
  res.json({ access_token: token, token_type: 'bearer', user: safeUser })
})

router.get('/me', authMiddleware, (req, res) => {
  const { password_hash: _, ...safeUser } = req.user
  res.json(safeUser)
})

module.exports = router
