import express from 'express'
import dotenv from 'dotenv'
import expenseRouter from './routes/expenses'
import authRouter from './routes/auth'
import groupsRouter from './routes/groups'
import cors from 'cors'
import path from 'path'
import fs from 'fs'
import { migrate } from 'drizzle-orm/libsql/migrator'
import { db } from './db'
import { seedDemo } from './seed'

dotenv.config()

if (!process.env.JWT_SECRET_KEY) {
  throw new Error('JWT_SECRET_KEY is not set. Copy .env.example to .env and fill it in.')
}

const app = express()
const PORT = process.env.PORT || 3000

app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' }))
app.use(express.json())
app.use('/api/auth', authRouter)
app.use('/api/groups/', groupsRouter)
app.use('/api/expenses/', expenseRouter)

// In production, the same server also serves the built React app,
// so the whole project runs as one service on one URL.
const clientDist = path.join(__dirname, '../../client/dist')
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist))
  app.get(/^(?!\/api\/).*/, (req, res) => res.sendFile(path.join(clientDist, 'index.html')))
}

app.use((req, res) => res.status(404).json({ error: 'route not found' }))

// Only start listening when run directly, so tests can import the app.
if (require.main === module) {
  const start = async () => {
    // Apply any pending migrations, so the database schema is always up to date.
    await migrate(db, { migrationsFolder: path.join(__dirname, '../drizzle') })
    if (process.env.SEED_DEMO === 'true') {
      await seedDemo()
    }
    app.listen(PORT, () => console.log(`listening on http://localhost:${PORT}`))
  }
  start().catch((err) => {
    console.error('failed to start server', err)
    process.exit(1)
  })
}

export default app
