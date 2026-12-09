import { sqliteTable, text, integer, uniqueIndex } from 'drizzle-orm/sqlite-core'

export const users = sqliteTable('users', {
  id: text('id').primaryKey(),
  email: text('email').notNull().unique(),
  password: text('password').notNull(),
  createdAt: text('created_at').notNull(),
})

export const groups = sqliteTable('groups', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  createdBy: text('created_by').notNull().references(() => users.id),
  createdAt: text('created_at').notNull(),
})

export const groupMembers = sqliteTable('group_members', {
  id: text('id').primaryKey(),
  groupId: text('group_id').notNull().references(() => groups.id),
  userId: text('user_id').notNull().references(() => users.id),
}, (table) => [
  uniqueIndex('group_members_group_user_idx').on(table.groupId, table.userId),
])

// Money is stored as integer cents to avoid floating-point rounding errors.
export const expenses = sqliteTable('expenses', {
  id: text('id').primaryKey(),
  groupId: text('group_id').notNull().references(() => groups.id),
  paidBy: text('paid_by').notNull().references(() => users.id),
  description: text('description').notNull(),
  amountCents: integer('amount_cents').notNull(),
  createdAt: text('created_at').notNull(),
})

export const expensesSplits = sqliteTable('expenses_split', {
  id: text('id').primaryKey(),
  expenseId: text('expense_id').notNull().references(() => expenses.id),
  userId: text('user_id').notNull().references(() => users.id),
  amountCents: integer('amount_cents').notNull(),
  settled: integer('settled', { mode: 'boolean' }).notNull().default(false),
})
