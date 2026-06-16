import Database from 'better-sqlite3'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import * as schema from './schema'
import dotenv from 'dotenv'

dotenv.config()

const sqlite = new Database(process.env.DB_PATH || './database.db')

export const db = drizzle(sqlite, { schema })
