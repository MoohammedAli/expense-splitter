import express, { Router } from 'express'
import dotenv from 'dotenv'
import expenseRouter from './routes/expenses'
import authRouter from './routes/auth'
import groupsRouter from './routes/groups'
import { authMiddlware } from './middleware'
import cors from 'cors'

dotenv.config()

const app = express()
const PORT = process.env.PORT || 3000

app.use(cors({ origin: 'http://localhost:5173' }))
app.use(express.json())
app.use('/api/auth', authRouter)
app.use('/api/groups/', groupsRouter)
app.use('/api/expenses/', expenseRouter)

app.use((req, res) => res.status(404).json({ error: 'route not found' }))

app.listen(PORT, () => console.log(`listening on http://localhost:${PORT}`))
