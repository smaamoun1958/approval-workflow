const path = require('path')
const { DatabaseSync } = require('node:sqlite')

const DB_PATH = process.env.SQLITE_PATH || path.join(__dirname, '..', 'workflow.db')
const db = new DatabaseSync(DB_PATH)

db.exec("PRAGMA journal_mode = WAL")
db.exec("PRAGMA foreign_keys = ON")

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    username    TEXT UNIQUE NOT NULL,
    email       TEXT UNIQUE NOT NULL,
    full_name   TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    role        TEXT NOT NULL DEFAULT 'employee',
    is_active   INTEGER NOT NULL DEFAULT 1,
    created_at  TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS transactions (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    title       TEXT NOT NULL,
    description TEXT,
    amount      REAL NOT NULL,
    type        TEXT NOT NULL,
    status      TEXT NOT NULL DEFAULT 'pending',
    submitter_id INTEGER NOT NULL REFERENCES users(id),
    current_step INTEGER NOT NULL DEFAULT 1,
    total_steps  INTEGER NOT NULL,
    created_at  TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at  TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS approval_steps (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    transaction_id  INTEGER NOT NULL REFERENCES transactions(id),
    approver_id     INTEGER REFERENCES users(id),
    required_role   TEXT NOT NULL,
    step_number     INTEGER NOT NULL,
    status          TEXT NOT NULL DEFAULT 'pending',
    comment         TEXT,
    acted_at        TEXT
  );

  CREATE TABLE IF NOT EXISTS notifications (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id         INTEGER NOT NULL REFERENCES users(id),
    transaction_id  INTEGER NOT NULL REFERENCES transactions(id),
    message         TEXT NOT NULL,
    is_read         INTEGER NOT NULL DEFAULT 0,
    created_at      TEXT NOT NULL DEFAULT (datetime('now'))
  );
`)

const PUBLIC_USER_FIELDS = 'id, username, email, full_name, role, is_active, created_at'

function getUser(id) {
  return db.prepare(`SELECT ${PUBLIC_USER_FIELDS} FROM users WHERE id = ?`).get(id)
}

function getFullTransaction(id) {
  const t = db.prepare('SELECT * FROM transactions WHERE id = ?').get(id)
  if (!t) return null
  const steps = db.prepare(
    'SELECT * FROM approval_steps WHERE transaction_id = ? ORDER BY step_number'
  ).all(id)
  return {
    ...t,
    submitter: getUser(t.submitter_id),
    approval_steps: steps.map((s) => ({
      ...s,
      approver: s.approver_id ? getUser(s.approver_id) : null,
    })),
  }
}

module.exports = { db, getUser, getFullTransaction, PUBLIC_USER_FIELDS }
