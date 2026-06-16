import { Response, Router } from 'express'
import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import { z } from 'zod'
import { nanoid } from 'nanoid'
import { db } from '../db'
import { users } from '../db/schema'
import { eq } from 'drizzle-orm'
import { authMiddlware, AuthRequest } from "../middleware";

const authRouter = Router()

authRouter.get('/test', (req, res) => {
  res.json({ message: 'router works' })
})

const authSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6)
})

authRouter.post('/register', async (req: AuthRequest, res: Response) => {
  const result = authSchema.safeParse(req.body)

  if (!result.success) {
    res.status(400).json({ error: result.error.flatten().fieldErrors })
    return
  }

  const { email, password } = result.data
  const existing = await db.select().from(users).where(eq(users.email, email))
  if (existing.length > 0) {
    res.status(409).json({ error: 'User already registered' })
    return
  }
  const hashedPassword = await bcrypt.hash(password, 10)
  await db.insert(users).values({
    id: nanoid(6),
    email,
    password: hashedPassword,
    createdAt: new Date().toISOString()
  })

  res.status(201).json({ message: 'User registered successfully' })
})

authRouter.post('/login', async (req: AuthRequest, res: Response) => {
  const result = authSchema.safeParse(req.body)
  if (!result.success) {
    res.status(401).json({ error: result.error.flatten().fieldErrors })
    return
  }
  const { email, password } = result.data
  const result2 = await db.select().from(users).where(eq(users.email, email))
  const user = result2[0]
  if (!user) {
    res.status(401).json({ error: 'User is not found' })
    return
  }
  const passwordMatch = await bcrypt.compare(password, user.password)
  if (!passwordMatch) {
    res.status(401).json({ error: 'Wrong password' })
    return
  }
  const token = jwt.sign(
    { id: user.id, email: user.email },
    process.env.JWT_SECRET_KEY as string,
    { expiresIn: '1h' }
  )
  res.status(200).json({ token, user: { id: user.id, email: user.email } })
})

authRouter.get('/me', authMiddlware, async (req: AuthRequest, res: Response) => {
  res.status(200).json({ id: req.user?.id, email: req.user?.email })
})

export default authRouter
