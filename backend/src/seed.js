const bcrypt = require('bcryptjs')
const { db } = require('./database')
const { getRequiredRoles, createNotification } = require('./routes/transactions')

const USERS = [
  { username: 'admin',  email: 'admin@company.com',  full_name: 'Admin User',   role: 'admin',    password: 'Admin@123' },
  { username: 'john',   email: 'john@company.com',   full_name: 'John Smith',   role: 'employee', password: 'John@123' },
  { username: 'alice',  email: 'alice@company.com',  full_name: 'Alice Johnson', role: 'employee', password: 'Alice@123' },
  { username: 'sarah',  email: 'sarah@company.com',  full_name: 'Sarah Miller', role: 'manager',  password: 'Sarah@123' },
  { username: 'david',  email: 'david@company.com',  full_name: 'David Kim',    role: 'director', password: 'David@123' },
  { username: 'cfo',    email: 'cfo@company.com',    full_name: 'Robert Chen',  role: 'cfo',      password: 'CFO@123' },
]

const TRANSACTIONS = [
  { title: 'Office Supplies Q1',  description: 'Pens, paper, printer ink for Q1',    amount: 245,   type: 'expense_reimbursement', submitter: 'john' },
  { title: 'AWS Invoice March',   description: 'Monthly cloud infrastructure costs', amount: 1850,  type: 'vendor_payment',        submitter: 'alice' },
  { title: 'New Laptops x5',      description: 'MacBook Pro 14 for engineering',     amount: 12500, type: 'purchase_order',        submitter: 'john' },
]

function seed() {
  if (db.prepare('SELECT COUNT(*) as c FROM users').get().c > 0) return

  const insertUser = db.prepare(
    'INSERT INTO users (username, email, full_name, role, password_hash) VALUES (?,?,?,?,?)'
  )
  const userIds = {}
  for (const u of USERS) {
    const { lastInsertRowid } = insertUser.run(u.username, u.email, u.full_name, u.role, bcrypt.hashSync(u.password, 10))
    userIds[u.username] = lastInsertRowid
  }

  const insertTx = db.prepare(
    'INSERT INTO transactions (title, description, amount, type, submitter_id, current_step, total_steps, created_at, updated_at) VALUES (?,?,?,?,?,1,?,datetime(\'now\',\'-2 hours\'),datetime(\'now\',\'-2 hours\'))'
  )
  const insertStep = db.prepare(
    'INSERT INTO approval_steps (transaction_id, required_role, step_number) VALUES (?,?,?)'
  )

  for (const t of TRANSACTIONS) {
    const roles = getRequiredRoles(t.amount)
    const { lastInsertRowid: txId } = insertTx.run(t.title, t.description, t.amount, t.type, userIds[t.submitter], roles.length)
    roles.forEach((role, i) => insertStep.run(txId, role, i + 1))
    createNotification(userIds['sarah'], txId, `New transaction '${t.title}' needs your approval`)
  }

  console.log('\n=== Demo accounts seeded ===')
  USERS.forEach((u) => console.log(`  ${u.username.padEnd(8)} / ${u.password.padEnd(12)}  (${u.role})`))
  console.log()
}

module.exports = { seed }
