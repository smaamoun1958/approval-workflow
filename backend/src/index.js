const path = require('path')
const express = require('express')
const cors = require('cors')

const app = express()

const isProd = process.env.NODE_ENV === 'production'

// In dev, proxy is used so we need CORS. In prod, same origin — CORS not needed.
if (!isProd) {
  app.use(cors({ origin: process.env.CORS_ORIGIN || 'http://localhost:5173', credentials: true }))
}

app.use(express.json())
app.use(express.urlencoded({ extended: true }))

// Auto-seed on first run
const { seed } = require('./seed')
seed()

app.use('/api/auth',          require('./routes/auth'))
app.use('/api/transactions',  require('./routes/transactions').router)
app.use('/api/approvals',     require('./routes/approvals'))
app.use('/api/notifications', require('./routes/notifications'))
app.use('/api/users',         require('./routes/users'))

app.use((err, _req, res, _next) => {
  console.error(err)
  res.status(500).json({ detail: 'Internal server error' })
})

// Serve React build in production
if (isProd) {
  const DIST = path.join(__dirname, '../../frontend/dist')
  app.use(express.static(DIST))
  app.get('*', (_req, res) => res.sendFile(path.join(DIST, 'index.html')))
}

const PORT = process.env.PORT || 8000
app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`))
