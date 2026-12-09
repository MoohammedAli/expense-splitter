import path from 'path'
import { migrate } from 'drizzle-orm/libsql/migrator'
import { db } from './db'
import { seedDemo } from './seed'

// Applies pending migrations and, if SEED_DEMO=true, creates the demo account.
// Runs on server start locally, and once per deploy on Vercel (see vercel.json).
export async function setupDatabase() {
  await migrate(db, { migrationsFolder: path.join(__dirname, '../drizzle') })
  if (process.env.SEED_DEMO === 'true') {
    await seedDemo()
  }
}

if (require.main === module) {
  setupDatabase()
    .then(() => console.log('database ready'))
    .catch((err) => {
      console.error('database setup failed', err)
      process.exit(1)
    })
}
