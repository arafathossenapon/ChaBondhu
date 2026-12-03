# Production readiness

**Hold public deployment.** Resolve the backend dependency findings, enforce ingress controls, and verify a staging release first. See the [security audit](security-audit.md).

## Infrastructure and build

Use an HTTPS static host for the Vite build, a NestJS service behind a controlled ingress, and PostgreSQL on a private network. Prefer a same-origin API proxy. Configure SPA fallback to index.html only for frontend routes, never for API or assets. Set VITE_API_BASE_URL at build time to the public HTTPS API URL or proxy path. It is public configuration.

Install locked dependencies with pnpm install --frozen-lockfile in the repository root and frontend directory. Build with pnpm run build and pnpm -C frontend build. Serve frontend/dist and start the backend with pnpm run start:prod. Verify assets, deep-link reloads, CORS, and browser behavior in staging.

## Backend environment

| Variable                                            | Purpose                                                                                        |
| --------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| NODE_ENV, APP_ENV                                   | Set production mode with production and prod.                                                  |
| JWT_BEARER_SECRET                                   | Inject a high-entropy random secret from the hosting secret store. Use at least 32 characters. |
| PORT                                                | Backend listener.                                                                              |
| DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_DATABASE | Private PostgreSQL endpoint and least-privilege runtime credentials.                           |
| CORS_ORIGINS                                        | Exact frontend origins for direct cross-origin calls, comma-separated.                         |
| COOKIE_SECRET                                       | Private signing value if cookie signing is configured.                                         |

The current TypeORM configuration has no explicit verified database TLS policy. For remote PostgreSQL, validate encrypted certificate-verified connectivity before release and add configuration if the chosen hosting requires it. Keep synchronize disabled. Limit direct access to the API process. Terminate HTTPS at ingress, overwrite forwarding headers, rate limit auth, and restrict /api and /api-json. The current /health route is a process check. Verify database readiness separately. Exercise service shutdown and restarts in staging. Offer expiry uses the in-process scheduler and conditional database updates.

## Future approved migration rollout

1. Pin the release commit and match the target by hostname, database and migration history. Review pending SQL and use a distinct migration role where practical.
2. Take a custom-format PostgreSQL backup, inspect its archive listing, and prove restore in an isolated database. Record the restore point and recovery time.
3. Rehearse with staging data. After explicit production approval, execute the established TypeScript migration runner from the matching release checkout. Check migration history, schema, constraints and application reads independently because the runner can report a failure without a reliable nonzero exit.
4. Start compatible application processes and verify health, auth, listings, order settlement and scheduler logs. Roll back application binaries only when they match the current schema. If recovery requires a restore or schema rollback, obtain separate approval and use the rehearsed procedure.

Production resources, migrations and deployment were outside this audit.
