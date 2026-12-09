import { db } from "../db";
import { Router, Response } from 'express'
import z from "zod";
import { nanoid } from "nanoid";
import { eq, inArray } from "drizzle-orm";
import { users, groups, groupMembers } from "../db/schema";
import { authMiddlware, AuthRequest, isGroupMember } from "../middleware";

const groupsRouter = Router()
groupsRouter.use(authMiddlware)

const createGroupSchema = z.object({
  name: z.string().min(1)
})

groupsRouter.post('/', async (req: AuthRequest, res: Response) => {
  const result = createGroupSchema.safeParse(req.body)
  if (!result.success) {
    res.status(400).json({ error: result.error.flatten().fieldErrors })
    return
  }
  const { name } = result.data
  const userId = req.user!.id
  const groupId = nanoid()

  await db.insert(groups).values({
    id: groupId,
    name,
    createdBy: userId,
    createdAt: new Date().toISOString()
  })

  await db.insert(groupMembers).values({
    id: nanoid(),
    groupId,
    userId
  })

  res.status(201).json({ id: groupId, name })
})

groupsRouter.get('/', async (req: AuthRequest, res: Response) => {
  const userId = req.user!.id
  const members = await db.select().from(groupMembers).where(eq(groupMembers.userId, userId))
  const groupIds = members.map(member => member.groupId)

  if (groupIds.length === 0) {
    res.status(200).json([])
    return
  }

  // List every group the user belongs to, not only the ones they created.
  const userGroups = await db.select().from(groups).where(inArray(groups.id, groupIds))
  res.status(200).json(userGroups)
})

groupsRouter.get('/:id', async (req: AuthRequest, res: Response) => {
  const groupId = req.params['id'] as string
  if (!(await isGroupMember(groupId, req.user!.id))) {
    res.status(403).json({ error: 'you are not a member of this group' })
    return
  }
  const group = await db.select().from(groups).where(eq(groups.id, groupId))

  if (group.length === 0) {
    res.status(404).json({ error: 'group not found' })
    return
  }

  const members = await db
                          .select({ id: users.id, email: users.email })
                          .from(groupMembers)
                          .innerJoin(users, eq(groupMembers.userId, users.id))
                          .where(eq(groupMembers.groupId, groupId))

  res.status(200).json({ ...group[0], members })
})

const addMemberSchema = z.object({
  email: z.string().email()
})

groupsRouter.post('/:id/members', async (req: AuthRequest, res: Response) => {
  const groupId = req.params['id'] as string
  const result = addMemberSchema.safeParse(req.body)
  if (!result.success) {
    res.status(400).json({ error: result.error.flatten().fieldErrors })
    return
  }

  if (!(await isGroupMember(groupId, req.user!.id))) {
    res.status(403).json({ error: 'you are not a member of this group' })
    return
  }

  const [userToAdd] = await db.select().from(users).where(eq(users.email, result.data.email))
  if (!userToAdd) {
    res.status(404).json({ error: 'no registered user with this email' })
    return
  }

  if (await isGroupMember(groupId, userToAdd.id)) {
    res.status(409).json({ error: 'user is already a member of this group' })
    return
  }

  await db.insert(groupMembers).values({
    id: nanoid(),
    groupId,
    userId: userToAdd.id
  })

  res.status(201).json({ id: userToAdd.id, email: userToAdd.email })
})

export default groupsRouter
