import bcrypt from 'bcryptjs'
import { nanoid } from 'nanoid'
import { eq } from 'drizzle-orm'
import type { BatchItem } from 'drizzle-orm/batch'
import { db } from './db'
import { users, groups, groupMembers, expenses, expensesSplits } from './db/schema'

// Creates a demo account with a ready-made group, so visitors can try the app without signing up.
// Runs only when SEED_DEMO=true, and only once (skips if the demo user already exists).
export const DEMO_EMAIL = 'demo@example.com'
export const DEMO_PASSWORD = 'demo1234'

export async function seedDemo() {
  const existing = await db.select().from(users).where(eq(users.email, DEMO_EMAIL))
  if (existing.length > 0) return

  const now = new Date().toISOString()
  const hashedPassword = await bcrypt.hash(DEMO_PASSWORD, 10)
  const people = [
    { id: nanoid(6), email: DEMO_EMAIL },
    { id: nanoid(6), email: 'sara@example.com' },
    { id: nanoid(6), email: 'omar@example.com' },
  ]
  const [demo, sara, omar] = people

  const groupId = nanoid()
  const demoExpenses = [
    { description: 'Hotel in Dahab', amountCents: 300000, paidBy: demo.id, settledFor: [sara.id] },
    { description: 'Diving trip', amountCents: 150000, paidBy: sara.id, settledFor: [] as string[] },
    { description: 'Seafood dinner', amountCents: 60075, paidBy: omar.id, settledFor: [] as string[] },
  ]

  const statements: BatchItem<'sqlite'>[] = [
    ...people.map(person => db.insert(users).values({ ...person, password: hashedPassword, createdAt: now })),
    db.insert(groups).values({ id: groupId, name: 'Dahab trip', createdBy: demo.id, createdAt: now }),
    ...people.map(person => db.insert(groupMembers).values({ id: nanoid(), groupId, userId: person.id })),
  ]

  for (const expense of demoExpenses) {
    const expenseId = nanoid()
    const baseShare = Math.floor(expense.amountCents / people.length)
    const leftoverCents = expense.amountCents % people.length
    statements.push(db.insert(expenses).values({
      id: expenseId, groupId, paidBy: expense.paidBy, description: expense.description,
      amountCents: expense.amountCents, createdAt: now,
    }))
    people.forEach((person, index) => {
      statements.push(db.insert(expensesSplits).values({
        id: nanoid(), expenseId, userId: person.id,
        amountCents: baseShare + (index < leftoverCents ? 1 : 0),
        settled: person.id === expense.paidBy || expense.settledFor.includes(person.id),
      }))
    })
  }

  await db.batch(statements as [BatchItem<'sqlite'>, ...BatchItem<'sqlite'>[]])
  console.log(`seeded demo account ${DEMO_EMAIL}`)
}
