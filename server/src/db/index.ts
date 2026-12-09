import { createClient } from '@libsql/client'
import { drizzle } from 'drizzle-orm/libsql'
import * as schema from './schema'
import dotenv from 'dotenv'

dotenv.config()

// Locally this is a SQLite file; in production it points at a hosted Turso database.
const client = createClient({
  url: process.env.DATABASE_URL || 'file:./database.db',
  authToken: process.env.DATABASE_AUTH_TOKEN,
})

export const db = drizzle(client, { schema })
