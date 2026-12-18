# src/

| Folder | What lives here | May import |
|---|---|---|
| `app/` | Next.js routes. `(public)`, `(auth)`, `(member)` are route groups (no URL change). `api/` is the backend's HTTP entry. | everything |
| `frontend/` | Browser code: components, hooks, `data/client.ts` (the only data entry for pages). | `shared/` |
| `backend/` | Server-only code: `data/` (the only data entry for API routes), auth, Prisma, email, R2, rate limits. | `shared/` |
| `shared/` | Safe in both: types, feature switches, pure helpers, browser-storage demo store. | `shared/` |

`frontend/` must never import `backend/` (it would ship server secrets and Prisma to the browser).

Full map: [docs/development/project-structure.md](../docs/development/project-structure.md).
