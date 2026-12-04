# Local development guide

Use Node.js and pnpm compatible with both lockfiles, PostgreSQL with an existing compatible database, and Microsoft Edge or another Playwright-supported browser. This review used Node.js 24 and PostgreSQL 18.

Install with `pnpm install --frozen-lockfile` at the root and again in `frontend`. Keep existing environment files private. The backend uses `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_DATABASE`, `PORT`, `CORS_ORIGINS`, and `JWT_BEARER_SECRET`. Production JWT rules are documented in the production guide. PostgreSQL must already have the expected schema. Leave TypeORM synchronization disabled and seek separate authorization for migrations.

From the repository root, use two PowerShell terminals. For a machine with the existing demo database, run the backend with process-only overrides.

```powershell
$env:DB_DATABASE = 'chabondhu_demo'
$env:PORT = '5001'
$env:CORS_ORIGINS = 'http://localhost:5173'
pnpm run start:dev
```

```powershell
$env:VITE_API_BASE_URL = 'http://localhost:5001'
pnpm -C frontend dev --host localhost --port 5173 --strictPort
```

Open the [frontend](http://localhost:5173), [API health](http://localhost:5001/health), or [Swagger](http://localhost:5001/api). Sign in with the existing local demo account for your role. On the original workstation the credentials are kept in the private ChaBondhu Demo folder under LocalAppData. Switch roles by signing out first. A full reload requires another sign-in because the token is held in memory.

Use `pnpm -C frontend build`, `pnpm -C frontend typecheck`, `pnpm -C frontend lint`, `pnpm -C frontend test` and `pnpm -C frontend test:browser`. Use `pnpm run build` and `pnpm exec tsc --noEmit` for the backend. The existing PostgreSQL integration harness executes migrations in test fixtures, so run only with separately approved isolated database setup. Backend ESLint 9 still lacks its flat configuration.

If startup fails, check the database service, database name, and port ownership. For frontend API failures, check the exact browser origin against CORS and confirm the frontend API base URL. Avoid changing shared configuration or stopping unrelated port listeners.
