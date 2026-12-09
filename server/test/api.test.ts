import './setup'
import { test, before } from 'node:test'
import assert from 'node:assert/strict'
import request from 'supertest'
import { migrate } from 'drizzle-orm/libsql/migrator'
import { db } from '../src/db'
import app from '../src/index'
import { seedDemo, DEMO_EMAIL, DEMO_PASSWORD } from '../src/seed'

async function registerAndLogin(email: string) {
  await request(app).post('/api/auth/register').send({ email, password: 'password123' })
  const res = await request(app).post('/api/auth/login').send({ email, password: 'password123' })
  return res.body.token as string
}

const auth = (token: string) => ({ Authorization: `Bearer ${token}` })

let aliceToken: string
let bobToken: string
let eveToken: string
let groupId: string

before(async () => {
  await migrate(db, { migrationsFolder: './drizzle' })
  aliceToken = await registerAndLogin('alice@example.com')
  bobToken = await registerAndLogin('bob@example.com')
  eveToken = await registerAndLogin('eve@example.com')

  const res = await request(app).post('/api/groups').set(auth(aliceToken)).send({ name: 'Trip' })
  groupId = res.body.id
})

test('login gives the same error for an unknown email and a wrong password', async () => {
  const unknown = await request(app).post('/api/auth/login').send({ email: 'nobody@example.com', password: 'password123' })
  const wrong = await request(app).post('/api/auth/login').send({ email: 'alice@example.com', password: 'wrongpass' })
  assert.equal(unknown.status, 401)
  assert.equal(wrong.status, 401)
  assert.deepEqual(unknown.body, wrong.body)
})

test('invalid login input returns 400, not 401', async () => {
  const res = await request(app).post('/api/auth/login').send({ email: 'not-an-email', password: '1' })
  assert.equal(res.status, 400)
})

test('protected routes reject requests without a token', async () => {
  const res = await request(app).get('/api/groups')
  assert.equal(res.status, 401)
})

test('a member can add another registered user to the group', async () => {
  const res = await request(app).post(`/api/groups/${groupId}/members`).set(auth(aliceToken)).send({ email: 'bob@example.com' })
  assert.equal(res.status, 201)

  const duplicate = await request(app).post(`/api/groups/${groupId}/members`).set(auth(aliceToken)).send({ email: 'bob@example.com' })
  assert.equal(duplicate.status, 409)

  const unknown = await request(app).post(`/api/groups/${groupId}/members`).set(auth(aliceToken)).send({ email: 'ghost@example.com' })
  assert.equal(unknown.status, 404)
})

test('an added member sees the group in their list', async () => {
  const res = await request(app).get('/api/groups').set(auth(bobToken))
  assert.equal(res.status, 200)
  assert.ok(res.body.some((group: { id: string }) => group.id === groupId))
})

test('a non-member gets 403 on every group and expense route', async () => {
  const responses = await Promise.all([
    request(app).get(`/api/groups/${groupId}`).set(auth(eveToken)),
    request(app).post(`/api/groups/${groupId}/members`).set(auth(eveToken)).send({ email: 'eve@example.com' }),
    request(app).get(`/api/expenses/${groupId}`).set(auth(eveToken)),
    request(app).get(`/api/expenses/balances/${groupId}`).set(auth(eveToken)),
    request(app).post('/api/expenses').set(auth(eveToken)).send({ groupId, description: 'hack', amount: 10 }),
  ])
  for (const res of responses) {
    assert.equal(res.status, 403)
  }
})

test('expenses split into exact cents, and settling updates balances', async () => {
  // Alice pays 10.01 for Alice and Bob: Bob owes 5.00 or 5.01, and the splits add up exactly.
  const created = await request(app).post('/api/expenses').set(auth(aliceToken)).send({ groupId, description: 'Dinner', amount: 10.01 })
  assert.equal(created.status, 201)

  const list = await request(app).get(`/api/expenses/${groupId}`).set(auth(aliceToken))
  const dinner = list.body.find((expense: { description: string }) => expense.description === 'Dinner')
  assert.equal(dinner.amount, 10.01)
  assert.equal(dinner.splits.length, 1)
  const bobSplit = dinner.splits[0]
  assert.equal(bobSplit.email, 'bob@example.com')

  let balances = await request(app).get(`/api/expenses/balances/${groupId}`).set(auth(aliceToken))
  const balanceOf = (email: string) => balances.body.find((b: { email: string }) => b.email === email).balance
  assert.equal(balanceOf('alice@example.com'), bobSplit.amount)
  assert.equal(balanceOf('bob@example.com'), -bobSplit.amount)

  // Bob can't mark his own debt as paid; Eve (not a member) can't either; Alice (the payer) can.
  const bobSettle = await request(app).patch(`/api/expenses/settle/${bobSplit.id}`).set(auth(bobToken))
  assert.equal(bobSettle.status, 403)
  const eveSettle = await request(app).patch(`/api/expenses/settle/${bobSplit.id}`).set(auth(eveToken))
  assert.equal(eveSettle.status, 403)
  const aliceSettle = await request(app).patch(`/api/expenses/settle/${bobSplit.id}`).set(auth(aliceToken))
  assert.equal(aliceSettle.status, 200)

  balances = await request(app).get(`/api/expenses/balances/${groupId}`).set(auth(aliceToken))
  assert.equal(balanceOf('alice@example.com'), 0)
  assert.equal(balanceOf('bob@example.com'), 0)
})

test('three-way split of 10.00 adds up to exactly 10.00', async () => {
  await request(app).post(`/api/groups/${groupId}/members`).set(auth(aliceToken)).send({ email: 'eve@example.com' })
  await request(app).post('/api/expenses').set(auth(bobToken)).send({ groupId, description: 'Taxi', amount: 10 })

  const list = await request(app).get(`/api/expenses/${groupId}`).set(auth(bobToken))
  const taxi = list.body.find((expense: { description: string }) => expense.description === 'Taxi')
  const othersCents = taxi.splits.reduce((sum: number, split: { amount: number }) => sum + Math.round(split.amount * 100), 0)
  // Bob's own share is excluded from the list; the other two shares are 3.34 + 3.33 or 3.33 + 3.33.
  assert.ok(othersCents === 667 || othersCents === 666)

  const balances = await request(app).get(`/api/expenses/balances/${groupId}`).set(auth(bobToken))
  const totalCents = balances.body.reduce((sum: number, b: { balance: number }) => sum + Math.round(b.balance * 100), 0)
  assert.equal(totalCents, 0)
})

test('demo seed runs once and gives a working account', async () => {
  await seedDemo()
  await seedDemo() // second run must be a no-op

  const login = await request(app).post('/api/auth/login').send({ email: DEMO_EMAIL, password: DEMO_PASSWORD })
  assert.equal(login.status, 200)

  const groups = await request(app).get('/api/groups').set(auth(login.body.token))
  assert.equal(groups.body.length, 1)

  const balances = await request(app).get(`/api/expenses/balances/${groups.body[0].id}`).set(auth(login.body.token))
  assert.equal(balances.body.length, 3)
  const totalCents = balances.body.reduce((sum: number, b: { balance: number }) => sum + Math.round(b.balance * 100), 0)
  assert.equal(totalCents, 0)
})
