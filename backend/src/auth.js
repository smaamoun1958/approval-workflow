const jwt = require('jsonwebtoken')
const { db } = require('./database')

const SECRET = 'change-this-secret-key-in-production'

function createToken(username) {
  return jwt.sign({ sub: username }, SECRET, { expiresIn: '8h' })
}

function authMiddleware(req, res, next) {
  const header = req.headers.authorization
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ detail: 'Not authenticated' })
  }
  try {
    const payload = jwt.verify(header.slice(7), SECRET)
    const user = db.prepare('SELECT * FROM users WHERE username = ? AND is_active = 1').get(payload.sub)
    if (!user) return res.status(401).json({ detail: 'User not found' })
    req.user = user
    next()
  } catch {
    res.status(401).json({ detail: 'Invalid or expired token' })
  }
}

module.exports = { createToken, authMiddleware }
