import { Request, Response, NextFunction } from 'express'
import jwt from 'jsonwebtoken'
import { AuthPayload } from './types'
import { and, eq } from 'drizzle-orm'
import { db } from './db'
import { groupMembers } from './db/schema'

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

export const isGroupMember = async (groupId: string, userId: string): Promise<boolean> => {
  const membership = await db
    .select()
    .from(groupMembers)
    .where(and(eq(groupMembers.groupId, groupId), eq(groupMembers.userId, userId)))
  return membership.length > 0
}
