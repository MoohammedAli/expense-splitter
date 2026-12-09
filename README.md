# expense-splitter

A full stack expense splitting app built with React, TypeScript, Node.js, Express, and SQLite. Create groups, add expenses, and automatically calculate who owes whom.

**Live demo:** _coming soon_ — log in with `demo@example.com` / `demo1234`

![Group page with balances and expenses](docs/group.png)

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
- Express 5
- SQLite (local file in development, [Turso](https://turso.tech) in production)
- Drizzle ORM
- bcrypt
- jsonwebtoken
- zod
- node:test + supertest (integration tests)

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

│   │   ├── middleware.ts   # JWT auth middleware + group membership check

│   │   └── index.ts        # Express app setup

│   ├── drizzle/            # SQL migrations
│   ├── test/               # API integration tests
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

Fill in `.env` (see `.env.example` for every option):
```
PORT=3000
JWT_SECRET_KEY=your_long_random_secret_here
DATABASE_URL=file:./database.db
SEED_DEMO=true
```

The server refuses to start if `JWT_SECRET_KEY` is missing. Database migrations run automatically on startup, and `SEED_DEMO=true` creates a demo account (`demo@example.com` / `demo1234`) with a sample group.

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

### Running the tests

```bash
cd server
pnpm test
```

The tests run against a fresh in-memory SQLite database. They cover login behaviour, adding members, the membership checks on every group and expense route, exact cent splitting, and settling.

## Deployment

The app deploys as **one free Render web service**: the build compiles the React client, and Express serves it alongside the API, so there is one URL and no CORS setup. The database is a free [Turso](https://turso.tech) database (hosted SQLite), because free Render services lose local files on every restart.

1. Create a Turso database and copy its URL (`libsql://...`) and an auth token.
2. In Render, create a new **Blueprint** from this repo. It reads `render.yaml`.
3. Set `DATABASE_URL` and `DATABASE_AUTH_TOKEN` when Render asks for them. `JWT_SECRET_KEY` is generated automatically.

Free Render services sleep when idle, so the first request after a while can take up to a minute.

### Changing the schema

Edit `server/src/db/schema.ts`, then run `pnpm db:generate` in `server/` to create a new migration. It is applied automatically the next time the server starts.

## How It Works

1. Register an account and log in
2. Create a group and it automatically adds you as a member
3. Add other registered users to the group by email
4. Add expenses to the group — the amount is split equally among all members, in exact cents
5. View live balances showing who owes whom
6. When someone pays you back, mark their share as settled (only the person who paid can do this)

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
| GET | `/api/groups/:id` | Get a group with members (members only) |
| POST | `/api/groups/:id/members` | Add a registered user by email (members only) |

### Expenses
| Method | Route | Description |
|--------|-------|-------------|
| POST | `/api/expenses` | Add an expense, auto-split (members only) |
| GET | `/api/expenses/:groupId` | List expenses with their splits (members only) |
| PATCH | `/api/expenses/settle/:splitId` | Mark a split as settled (only the payer) |
| GET | `/api/expenses/balances/:groupId` | Get balances for a group (members only) |

## Database Schema

Five tables: `users`, `groups`, `group_members`, `expenses`, `expenses_split`. Foreign keys link them — see `server/src/db/schema.ts` for the full definitions.

## Design Decisions

- **Money is stored as integer cents.** Floating-point numbers can't represent values like 0.1 exactly, so amounts are converted to cents on the way in and back to currency units on the way out.
- **Splits always add up exactly.** An amount that doesn't divide evenly (10.00 between 3 people) gives the leftover cents to the first members, so the shares are 3.34 + 3.33 + 3.33.
- **An expense and its splits are saved in one transaction**, so the database never holds an expense without its splits.
- **Authorization is checked per group.** Being logged in isn't enough: every group and expense route checks that you are a member of that group, and only the person who paid can mark a share as settled.

## Security Notes

- Passwords are hashed with bcrypt (10 salt rounds)
- JWT tokens expire after 1 hour
- All group and expense routes require a valid token **and** membership of the group (non-members get `403`)
- Login returns the same error for an unknown email and a wrong password, so it never reveals whether an email exists
- Validation errors return `400` with field-level messages
