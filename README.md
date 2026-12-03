# SlotSwap

A university course section swapping platform built with [Next.js](https://nextjs.org), TypeScript, Tailwind CSS, and PostgreSQL with [Prisma ORM](https://www.prisma.io/). Students can post the section they hold and the sections they want, and SlotSwap matches 2-way and 3-way swap cycles while checking schedule clashes before confirmation.

## Prerequisites

- **Node.js** (v20+ recommended) and **npm**
- **PostgreSQL** (local instance or hosted database)

## 1. Install Dependencies

```bash
npm install
```

## 2. Configure Environment Variables

Copy `.env.example` to `.env` in the project root (`.env` is ignored by git):

```bash
cp .env.example .env
```

Or on Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

### Required Variables

```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/slotswap?schema=public"
AUTH_SECRET="replace-with-a-random-secret-at-least-32-characters-long"
```

You can generate a 32+ character `AUTH_SECRET` with:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### Optional Variables

Defined in `src/lib/env.ts` (and `src/app/robots.ts` / `src/app/sitemap.ts`):

```env
APP_URL="http://localhost:3000"
SESSION_DAYS=7
ALLOWED_EMAIL_DOMAINS=""
TRUST_PROXY="false"

# SMTP (optional — if SMTP_HOST or SMTP_USER is omitted, emails are logged to the console)
SMTP_HOST=""
SMTP_PORT=587
SMTP_USER=""
SMTP_PASS=""
SMTP_FROM="SlotSwap <no-reply@slotswap.example>"

# Seed / Admin defaults
ADMIN_EMAIL="admin@slotswap.example"
ADMIN_PASSWORD="AdminPassword123"

# SEO metadata base URL
NEXT_PUBLIC_SITE_URL="https://slotswap.example"
```

## 3. Initialize the Database

This project uses Prisma 7 with its configuration in `prisma7.config.ts`, and generates the Prisma Client into `src/generated/prisma` (gitignored).

1. **Generate the Prisma Client:**

   ```bash
   npx prisma generate --config prisma7.config.ts
   ```

2. **Push the schema to your PostgreSQL database:**

   ```bash
   npx prisma db push --config prisma7.config.ts
   ```

   *(If you want to create migration history instead, run `npx prisma migrate dev --name init --config prisma7.config.ts`.)*

3. **Seed initial data (departments, courses, terms, sections, settings, and demo accounts):**

   ```bash
   npx prisma db seed --config prisma7.config.ts
   ```

   Or run the seed script directly:

   ```bash
   npx tsx prisma/seed.ts
   ```

### Seeded Accounts

All seeded users in `prisma/seed.ts` share the password from `ADMIN_PASSWORD` (default: `AdminPassword123`):

- **Admin:** `nusrat.jahan@northsouth.edu`
- **Student:** `tanvir.hasan@northsouth.edu`

## 4. Run the Project

### Development

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

- **API Documentation UI:** [http://localhost:3000/api-doc](http://localhost:3000/api-doc)
- **OpenAPI JSON:** [http://localhost:3000/api/doc](http://localhost:3000/api/doc)
- **HTTP Smoke Tests:** See `docs/auth-smoke-tests.http`

### Production

```bash
npm run build
npm run start
```

## Useful Commands

| Command | Description |
| --- | --- |
| `npm run dev` | Start Next.js development server |
| `npm run build` | Build production bundle |
| `npm run start` | Start production server |
| `npm run lint` | Run ESLint |
| `npx tsc --noEmit` | Run TypeScript type check |
| `npx prisma studio --config prisma7.config.ts` | Open Prisma Studio to inspect database tables |
