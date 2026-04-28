const express = require('express')
const { db } = require('../database')
const { authMiddleware } = require('../auth')

const router = express.Router()

router.get('/', authMiddleware, (req, res) => {
  res.json(
    db.prepare(
      'SELECT * FROM notifications WHERE user_id=? ORDER BY created_at DESC LIMIT 50'
    ).all(req.user.id)
  )
})

router.get('/unread-count', authMiddleware, (req, res) => {
  const count = db.prepare(
    'SELECT COUNT(*) as c FROM notifications WHERE user_id=? AND is_read=0'
  ).get(req.user.id).c
  res.json({ count })
})

router.put('/read-all/all', authMiddleware, (req, res) => {
  db.prepare('UPDATE notifications SET is_read=1 WHERE user_id=? AND is_read=0').run(req.user.id)
  res.json({ message: 'All marked as read' })
})

router.put('/:id/read', authMiddleware, (req, res) => {
  db.prepare('UPDATE notifications SET is_read=1 WHERE id=? AND user_id=?').run(
    Number(req.params.id), req.user.id
  )
  res.json({ message: 'Marked as read' })
})

module.exports = router
