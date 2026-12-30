# MyPlug

A technician marketplace that connects customers with skilled service professionals such as plumbers, electricians, mechanics and tutors.

## Key capabilities

- Service-category browsing and technician search.
- Technician profiles and ratings/reviews.
- Job board, job details and posting.
- Sign-in, registration, user dashboard and settings.
- Administrative dashboard.

## Technology

React · TypeScript · Vite · Wouter · Express · Drizzle ORM · Tailwind CSS · TanStack Query · Radix UI / shadcn-style components · PostgreSQL

## Repository layout

- `client/src/pages/` — public and account experiences.
- `client/src/components/shared/` — cards and filters.
- `server/` — Express API, storage and database.
- `shared/schema.ts` — shared model.
- `replit.md` — architecture notes.

## Local development

Use a current Node.js version supported by the project and npm. From the repository root:

```sh
git clone https://github.com/Thagantero/MyPlug.git
cd MyPlug
npm ci
npm run dev
```

Open the local address printed by the development server.

Set `DATABASE_URL` before starting the server. For a new development database only, review `shared/schema.ts` and run `npm run db:push` to provision the schema.

## Available commands

| Command | Purpose |
| --- | --- |
| `npm run build` | Create the production build |
| `npm run start` | Start the configured production server |
| `npm run check` | Check TypeScript types |

## Operational notes

Requires PostgreSQL via DATABASE_URL. Verify identity, authorization, and marketplace data handling before opening public registration.
