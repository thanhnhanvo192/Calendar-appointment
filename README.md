# Calendar Appointment Monorepo

Monorepo scaffold for a calendar appointment scheduling app.

## Packages

- `backend`: Express 4 API with TypeScript, Prisma, and MySQL
- `frontend`: React 18 SPA with TypeScript, React Query, and Tailwind CSS
- `shared`: shared TypeScript types used by both apps

## Scripts

- `npm run dev` starts all packages in development mode
- `npm run build` builds all packages
- `npm run typecheck` runs TypeScript checks across the workspace

## Notes

- Update the backend database connection in `backend/.env` before running Prisma commands.
- Install dependencies from the workspace root with your package manager of choice.
