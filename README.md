# expense-splitter

A full stack expense splitting app built with React, TypeScript, Node.js, Express, and SQLite. Create groups, add expenses, and automatically calculate who owes whom.

## Tech Stack

**Frontend**
- React
- TypeScript
- Vite
- Tailwind CSS
- React Router
- Axios

**Backend**
- Node.js
- TypeScript
- Express 4
- SQLite
- Drizzle ORM
- bcrypt
- jsonwebtoken
- zod

## Project Structure
```
expense-splitter/

├── client/                 # React frontend

│   ├── src/

│   │   ├── pages/          # Login, Register, Dashboard, GroupDetail

│   │   ├── context/        # AuthContext for shared auth state

│   │   └── App.tsx         # Routes

│   └── vite.config.ts

├── server/                 # Node backend

│   ├── src/

│   │   ├── db/             # Drizzle schema and connection

│   │   ├── routes/         # auth, groups, expenses

│   │   ├── middleware.ts   # JWT auth middleware

│   │   └── index.ts        # Express app setup

│   └── drizzle.config.ts

└── .gitignore
```

## Getting Started

### Prerequisites

- Node.js 22 (LTS recommended — newer versions may have native module compatibility issues)
- pnpm

### Backend Setup

```bash
cd server
pnpm install
cp .env.example .env
```

Fill in `.env`:
```
PORT=3000
JWT_SECRET=your_long_random_secret_here
DB_PATH=./database.db
```

Create the database:
```bash
pnpm db:push
```

Start the server:
```bash
pnpm dev
```

### Frontend Setup

```bash
cd client
pnpm install
pnpm dev
```

Visit `http://localhost:5173`

## How It Works

1. Register an account and log in
2. Create a group and it automatically adds you as a member
3. Add expenses to the group — the amount is split equally among all members
4. View live balances showing who owes whom
5. Mark individual shares as settled once paid back

## API Endpoints

### Auth
| Method | Route | Description |
|--------|-------|-------------|
| POST | `/api/auth/register` | Create a new account |
| POST | `/api/auth/login` | Log in and receive a JWT |
| GET | `/api/auth/me` | Get the current user (protected) |

### Groups
| Method | Route | Description |
|--------|-------|-------------|
| POST | `/api/groups` | Create a group (protected) |
| GET | `/api/groups` | List your groups (protected) |
| GET | `/api/groups/:id` | Get a group with members (protected) |

### Expenses
| Method | Route | Description |
|--------|-------|-------------|
| POST | `/api/expenses` | Add an expense, auto-split (protected) |
| GET | `/api/expenses/:groupId` | List expenses for a group (protected) |
| PATCH | `/api/expenses/settle/:splitId` | Mark a split as settled (protected) |
| GET | `/api/expenses/balances/:groupId` | Get balances for a group (protected) |

## Database Schema

Five tables: `users`, `groups`, `group_members`, `expenses`, `expense_splits`. Foreign keys link them — see `server/src/db/schema.ts` for the full definitions.

## Security Notes

- Passwords are hashed with bcrypt (10 salt rounds)
- JWT tokens expire after 1 hour
- All group and expense routes require a valid token
- Error messages never reveal whether an email exists in the system
