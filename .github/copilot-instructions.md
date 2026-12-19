# HRMS Project Instructions

## Stack
- Monorepo (npm workspaces): `HRMS-Server/` (Express 4, TypeScript ESM with `.js` import suffixes, Mongoose, Better Auth) and `HRMS-Ui/` (Next.js 16 App Router, React 19, Tailwind CSS 4, DaisyUI 5, `@/` -> `src/`).

## Rules
- Never run `npm run dev`, `npm run build`, `next build`, migrations, or database commands unless explicitly asked.
- Never open, print, or commit real `.env` files or secrets; use `.env.example` placeholders only.
- Preserve existing API routes, response shapes, model fields, and permissions unless asked to change them.

## Server (`HRMS-Server`)
- Code style: no semicolons, single quotes, ESM imports with `.js` extensions.
- Wrap async controllers with `catchAsync` and throw `ApiError` for domain/HTTP errors.
- Validate and coerce query/body inputs (`typeof`, enums, ObjectId checks, `page >= 1`, `1 <= limit <= 100`).
- Protect routes with `verifyUser` + `requireRoles` / `verifyPermissions`.

## UI (`HRMS-Ui`)
- Keep server pages thin (`page.tsx`); place interactive state in `*Client.tsx` or `components/modules/`.
- Use `@/components/ui/` for shared primitives, `@/components/guards/` for auth/role guards, and `@/services/` for API calls.
- Keep client-side route guards for UX only; server authorization is authoritative.
