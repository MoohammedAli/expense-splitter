import { NextFunction, Request, Response } from 'express'
import jwt from 'jsonwebtoken'
import dotenv from 'dotenv'
import { AuthPayload } from './types'

dotenv.config()

export interface AuthRequest extends Request {
  user?: AuthPayload
}

export const authMiddlware = (req: AuthRequest, res: Response, next: NextFunction) => {
  const authHeader = req.headers['authorization']

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'No token provided' })
    return
  }
  const token = authHeader.split(' ')[1]
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET_KEY as string) as AuthPayload
    req.user = decoded
    next()
  } catch {
    res.status(401).json({ error: 'invalid or expired token' })
  }
}
