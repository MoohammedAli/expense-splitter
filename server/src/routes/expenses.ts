import { Router, Response } from "express";
import z from 'zod'
import { db } from "../db";
import { expenses, expensesSplits, users, groupMembers } from "../db/schema";
import { authMiddlware, AuthRequest } from "../middleware";
import { nanoid } from "nanoid";
import { eq } from "drizzle-orm";

const router = Router()

router.use(authMiddlware)

const createExpenseSchema = z.object({
  groupId: z.string(),
  description: z.string().min(1),
  amount: z.number().positive()
})

router.post('/', async (req: AuthRequest, res: Response) => {
  const result = createExpenseSchema.safeParse(req.body)
  if (!result.success) {
    res.status(401).json({ error: result.error.flatten().fieldErrors })
    return
  }
  const { groupId, description, amount } = result.data
  const paidBy = req.user!.id
  const members = await db.select().from(groupMembers).where(eq(groupMembers.groupId, groupId))

  if (members.length === 0) {
    res.status(404).json({ error: 'group not found or has no members' })
    return
  }

  const expenseId = nanoid()
  await db.insert(expenses).values({
    id: expenseId,
    groupId,
    paidBy,
    description,
    amount,
    createdAt: new Date().toISOString()
  })

  const splitAmount = amount / members.length

  for (const member of members) {
    await db.insert(expensesSplits).values({
      id: nanoid(),
      expenseId,
      userId: member.userId,
      amount: splitAmount,
      settled: member.userId === paidBy
    })
  }

  res.status(201).json({ id: expenseId, description, amount, splitAmount })
})

router.get('/:groupId', async (req: AuthRequest, res: Response) => {
  const groupId = req.params['groupId'] as string
  const groupExpenses = await db.select({
    id: expenses.id,
    description: expenses.description,
    amount: expenses.amount,
    createdAt: expenses.createdAt,
    paidByEmail: users.email
  }).from(expenses)
    .innerJoin(users, eq(expenses.paidBy, users.id))
    .where(eq(expenses.groupId, groupId))

  res.status(200).json(groupExpenses)
})

router.patch('/settle/:splitId', async (req: AuthRequest, res: Response) => {
  const splitId = req.params['splitId'] as string
  await db
          .update(expensesSplits)
          .set({ settled: true })
          .where(eq(expensesSplits.id, splitId))

  res.status(200).json({ message: 'split marked as settled' })
})

router.get('/balances/:groupId', async (req: AuthRequest, res: Response) => {
  const groupId = req.params['groupId'] as string
  const groupExpenses = await db
                                .select()
                                .from(expenses)
                                .where(eq(expenses.groupId, groupId))

  const balances: Record<string, number> = {}

  for (const expense of groupExpenses) {
    balances[expense.paidBy] = (balances[expense.paidBy] || 0) + expense.amount

    const splits = await db.select().from(expensesSplits).where(eq(expensesSplits.expenseId, expense.id))

    for (const split of splits) {
      balances[split.userId] = (balances[split.userId] || 0) - split.amount
    }
  }

  const result = await Promise.all(
    Object.entries(balances).map(async ([userId, balance]) => {
      const user = await db.select().from(users).where(eq(users.id, userId));
      return {
        userId,
        email: user[0]?.email,
        balance: Math.round(balance * 100) / 100
      }
    })
  )
  res.status(200).json(result)
})

export default router
