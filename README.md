# Ledger — Carbon Footprint Awareness Platform

Ledger turns daily transport, food, energy, and purchasing decisions into a running
CO₂e tally, with personalized, impact-ranked recommendations for reducing it.

## Stack

- **Client**: React 18 + Vite, React Router, Recharts
- **Server**: Node.js (ES modules) + Express, PostgreSQL, JWT auth, Zod validation
- **Calculation engine**: pure-function emissions module, unit-tested with Vitest

## Project structure

```
ledger/
├── server/
│   ├── src/
│   │   ├── lib/
│   │   │   ├── emissionFactors.js   # sourced emission factor coefficients
│   │   │   ├── calculator.js        # pure calculation engine
│   │   │   └── auth.js              # JWT helpers + middleware
│   │   ├── routes/                  # auth, activities, insights, goals
│   │   ├── db/                      # schema.sql, pool, migrate, seed
│   │   ├── __tests__/                # Vitest suite for calculator.js
│   │   └── index.js                 # Express app entrypoint
│   ├── Dockerfile
│   └── package.json
├── client/
│   ├── src/
│   │   ├── pages/                   # Landing, Login, Register, Dashboard, LogActivity
│   │   ├── context/AuthContext.jsx
│   │   ├── lib/api.js
│   │   └── styles/                  # design tokens + global styles
│   ├── Dockerfile
│   ├── nginx.conf
│   └── package.json
└── docker-compose.yml
```

## Local development

### 1. Database
```bash
docker run -d --name ledger-db -e POSTGRES_USER=ledger -e POSTGRES_PASSWORD=ledger \
  -e POSTGRES_DB=ledger -p 5432:5432 postgres:16-alpine
```

### 2. Server
```bash
cd server
cp .env.example .env
npm install
npm run migrate   # creates tables
npm run seed       # demo user: demo@ledger.app / DemoPass123!
npm run dev         # http://localhost:4000
```

### 3. Client
```bash
cd client
npm install
npm run dev          # http://localhost:5173
```

### 4. Run tests
```bash
cd server
npm test              # Vitest, with coverage report
```

## Deployment (Docker Compose — single host)

```bash
JWT_SECRET=$(openssl rand -hex 32) docker compose up -d --build
docker compose exec server npm run migrate
docker compose exec server npm run seed   # optional demo data
```
The client is served on `:8080`, proxying `/api` to the server container.

## Deployment (managed cloud — recommended for production)

1. **Database**: provision managed Postgres (e.g. Neon, Supabase, RDS, Render Postgres).
2. **Server**: deploy `server/` to Render, Railway, Fly.io, or any Node host. Set
   `DATABASE_URL`, `JWT_SECRET` (long random value), `CORS_ORIGINS` (your client's
   deployed origin), and `NODE_ENV=production`. Run `npm run migrate` once after deploy.
3. **Client**: deploy `client/` (static `dist/` output) to Vercel, Netlify, or
   Cloudflare Pages. Set `VITE_API_BASE` to your server's public URL + `/api`.

## Security notes

- Passwords hashed with bcrypt (cost factor 12)
- JWT-based auth, 7-day expiry, fails closed in production without `JWT_SECRET`
- Parameterized SQL throughout — no string-built queries
- Helmet for security headers, tiered rate limiting (stricter on auth routes)
- Generic auth error messages to prevent user enumeration
- DB-level CHECK constraints as defense-in-depth beyond app-layer validation

## Emission factor sources

Coefficients in `server/src/lib/emissionFactors.js` are drawn from the EPA Emission
Factors Hub, DEFRA/BEIS UK Government GHG Conversion Factors, the Poore & Nemecek
(2018) food lifecycle dataset, and IPCC AR5/AR6 default values. These are
defensible averages suitable for personal footprint estimation, not a substitute
for a certified lifecycle assessment.
