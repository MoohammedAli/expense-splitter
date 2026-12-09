import express from 'express'
import dotenv from 'dotenv'
import expenseRouter from './routes/expenses'
import authRouter from './routes/auth'
import groupsRouter from './routes/groups'
import cors from 'cors'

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

app.use((req, res) => res.status(404).json({ error: 'route not found' }))

// Only start listening when run directly, so tests can import the app.
if (require.main === module) {
  app.listen(PORT, () => console.log(`listening on http://localhost:${PORT}`))
}

export default app
