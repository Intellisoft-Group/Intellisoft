# Intellisoft

Company website and staff workspace for [Intellisoft](https://www.intellisoft.in).

The public site is a Next.js App Router application. The workspace at `/workspace` manages inquiries, blog posts, media, CMS content, and staff users. Content is stored in PostgreSQL and published to JSON for the public pages.

## Requirements

- Node.js 20 or later
- PostgreSQL 16 or later

## Local setup

```bash
cp .env.example .env
```

Set `DATABASE_URL`, `SESSION_SECRET`, and the seed admin values in `.env`. Then:

```bash
npm install
npm run db:push
npm run db:seed
npm run dev
```

- Site: http://localhost:3000/
- Workspace: http://localhost:3000/workspace/login

## Scripts

| Command | Purpose |
|---------|---------|
| `npm run dev` | Start the local development server |
| `npm run build` | Create a production build |
| `npm run start` | Serve the production build |
| `npm run typecheck` | Run TypeScript checks |
| `npm run db:push` | Apply the database schema |
| `npm run db:seed` | Create the initial super admin and import content |
| `npm run import:india` | Import India location pages |

## Project layout

| Path | Purpose |
|------|---------|
| `src/` | Next.js pages, workspace UI, APIs, and libraries |
| `public/` | Static files served by Next.js |
| `assets/` | Source content JSON and images used by the CMS |
| `content/blog/` | Published blog posts |
| `content/location-pages/` | India city and city-service pages |
| `scripts/` | Import and publish utilities |

## Workspace roles

| Role | Access |
|------|--------|
| sales / support | Overview, inquiries, blog, media |
| editor | Overview, blog, media, CMS, categories |
| admin | Inquiries, blog, media, CMS, categories |
| super_admin | Admin access plus users and workspace settings |

Public contact, quote, and campaign forms post to `/api/v1/inquiries`.

## Environment

Copy `.env.example` to `.env`. Do not commit `.env` or other secret files.

SMTP settings are optional. If they are empty, inquiry notifications stay disabled.
