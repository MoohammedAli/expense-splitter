import { sqliteTable, text, real, integer } from 'drizzle-orm/sqlite-core'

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
})

export const expenses = sqliteTable('expenses', {
  id: text('id').primaryKey(),
  groupId: text('group_id').notNull().references(() => groups.id),
  paidBy: text('paid_by').notNull().references(() => users.id),
  description: text('description').notNull(),
  amount: real('amount').notNull(),
  createdAt: text('created_at').notNull(),
})

export const expensesSplits = sqliteTable('expenses_split', {
  id: text('id').primaryKey(),
  expenseId: text('expense_id').notNull().references(() => expenses.id),
  userId: text('user_id').notNull().references(() => users.id),
  amount: real('amount').notNull(),
  settled: integer('settled', { mode: 'boolean' }).notNull().default(false),
})
