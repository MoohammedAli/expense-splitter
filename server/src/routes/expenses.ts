import { Router, Response } from "express";
import z from 'zod'
import { db } from "../db";
import { expenses, expensesSplits, users, groupMembers } from "../db/schema";
import { authMiddlware, AuthRequest, isGroupMember } from "../middleware";
import { nanoid } from "nanoid";
import { eq, inArray } from "drizzle-orm";

const router = Router()

router.use(authMiddlware)

const createExpenseSchema = z.object({
  groupId: z.string(),
  description: z.string().min(1),
  amount: z.number().positive()
})

const toCents = (amount: number) => Math.round(amount * 100)
const fromCents = (cents: number) => cents / 100

router.post('/', async (req: AuthRequest, res: Response) => {
  const result = createExpenseSchema.safeParse(req.body)
  if (!result.success) {
    res.status(400).json({ error: result.error.flatten().fieldErrors })
    return
  }
  const { groupId, description, amount } = result.data
  const paidBy = req.user!.id

  if (!(await isGroupMember(groupId, paidBy))) {
    res.status(403).json({ error: 'you are not a member of this group' })
    return
  }

  const amountCents = toCents(amount)
  if (amountCents < 1) {
    res.status(400).json({ error: { amount: ['amount must be at least 0.01'] } })
    return
  }

  const members = await db.select().from(groupMembers).where(eq(groupMembers.groupId, groupId))

  // Split in whole cents; the first members absorb the leftover cents
  // so the splits always add up exactly to the expense amount.
  const baseShare = Math.floor(amountCents / members.length)
  const leftoverCents = amountCents % members.length

  const expenseId = nanoid()

  // One atomic batch, so an expense is never saved without its splits.
  const insertExpense = db.insert(expenses).values({
    id: expenseId,
    groupId,
    paidBy,
    description,
    amountCents,
    createdAt: new Date().toISOString()
  })

  const insertSplits = members.map((member, index) =>
    db.insert(expensesSplits).values({
      id: nanoid(),
      expenseId,
      userId: member.userId,
      amountCents: baseShare + (index < leftoverCents ? 1 : 0),
      settled: member.userId === paidBy
    })
  )

  await db.batch([insertExpense, ...insertSplits])

  res.status(201).json({ id: expenseId, description, amount: fromCents(amountCents), splitAmount: fromCents(baseShare) })
})

router.get('/:groupId', async (req: AuthRequest, res: Response) => {
  const groupId = req.params['groupId'] as string
  const userId = req.user!.id

  if (!(await isGroupMember(groupId, userId))) {
    res.status(403).json({ error: 'you are not a member of this group' })
    return
  }

  const groupExpenses = await db.select({
    id: expenses.id,
    description: expenses.description,
    amountCents: expenses.amountCents,
    createdAt: expenses.createdAt,
    paidBy: expenses.paidBy,
    paidByEmail: users.email
  }).from(expenses)
    .innerJoin(users, eq(expenses.paidBy, users.id))
    .where(eq(expenses.groupId, groupId))

  const expenseIds = groupExpenses.map(expense => expense.id)
  const splits = expenseIds.length === 0 ? [] : await db.select({
    id: expensesSplits.id,
    expenseId: expensesSplits.expenseId,
    userId: expensesSplits.userId,
    email: users.email,
    amountCents: expensesSplits.amountCents,
    settled: expensesSplits.settled
  }).from(expensesSplits)
    .innerJoin(users, eq(expensesSplits.userId, users.id))
    .where(inArray(expensesSplits.expenseId, expenseIds))

  res.status(200).json(groupExpenses.map(expense => ({
    id: expense.id,
    description: expense.description,
    amount: fromCents(expense.amountCents),
    createdAt: expense.createdAt,
    paidByEmail: expense.paidByEmail,
    paidByMe: expense.paidBy === userId,
    splits: splits
      .filter(split => split.expenseId === expense.id && split.userId !== expense.paidBy)
      .map(split => ({
        id: split.id,
        email: split.email,
        amount: fromCents(split.amountCents),
        settled: split.settled
      }))
  })))
})

router.patch('/settle/:splitId', async (req: AuthRequest, res: Response) => {
  const splitId = req.params['splitId'] as string

  const [split] = await db
    .select({ id: expensesSplits.id, paidBy: expenses.paidBy })
    .from(expensesSplits)
    .innerJoin(expenses, eq(expensesSplits.expenseId, expenses.id))
    .where(eq(expensesSplits.id, splitId))

  if (!split) {
    res.status(404).json({ error: 'split not found' })
    return
  }

  // Only the person who paid (and is owed the money) can confirm they were paid back.
  if (split.paidBy !== req.user!.id) {
    res.status(403).json({ error: 'only the person who paid can mark a share as settled' })
    return
  }

  await db
    .update(expensesSplits)
    .set({ settled: true })
    .where(eq(expensesSplits.id, splitId))

  res.status(200).json({ message: 'split marked as settled' })
})

router.get('/balances/:groupId', async (req: AuthRequest, res: Response) => {
  const groupId = req.params['groupId'] as string

  if (!(await isGroupMember(groupId, req.user!.id))) {
    res.status(403).json({ error: 'you are not a member of this group' })
    return
  }

  const members = await db
    .select({ id: users.id, email: users.email })
    .from(groupMembers)
    .innerJoin(users, eq(groupMembers.userId, users.id))
    .where(eq(groupMembers.groupId, groupId))

  // Every member starts at zero so they all appear in the result.
  const balancesCents: Record<string, number> = {}
  for (const member of members) {
    balancesCents[member.id] = 0
  }

  // Each unsettled split is a debt from the split's user to the expense's payer.
  // The payer's own split is created as settled, so it never counts.
  const groupSplits = await db
    .select({ userId: expensesSplits.userId, amountCents: expensesSplits.amountCents, paidBy: expenses.paidBy, settled: expensesSplits.settled })
    .from(expensesSplits)
    .innerJoin(expenses, eq(expensesSplits.expenseId, expenses.id))
    .where(eq(expenses.groupId, groupId))

  for (const split of groupSplits) {
    if (split.settled) continue
    balancesCents[split.paidBy] = (balancesCents[split.paidBy] || 0) + split.amountCents
    balancesCents[split.userId] = (balancesCents[split.userId] || 0) - split.amountCents
  }

  res.status(200).json(members.map(member => ({
    userId: member.id,
    email: member.email,
    balance: fromCents(balancesCents[member.id])
  })))
})

export default router
