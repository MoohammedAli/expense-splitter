import { Request, Response, Router } from 'express'
import jwt from 'jsonwebtoken'
import { z } from 'zod'
import bcrypt from 'bcrypt'
import dotenv from 'dotenv'
import { authMiddlware, AuthRequest } from "../middleware";

dotenv.config()

const auth = Router()

const authSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6)
})

auth.post('/regiser', async (req: AuthRequest, res: Response) => {
  const result = authSchema.safeParse(req.body)

  if (!result.success) {
    res.status(401).json({ error: result.error.flatten().fieldErrors })
    return
  }

  const { email, password } = result.data
  const hashedPassword = await bcrypt.hash(password, 10)
  
})

export default auth
