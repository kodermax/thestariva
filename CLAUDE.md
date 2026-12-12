# CLAUDE.md

Always reply to the user in Russian (отвечай всегда на русском).

Bun + Turborepo monorepo: a Next.js 16 app with an end-to-end typed oRPC API,
Drizzle ORM (Postgres), Better Auth, React Email, and shadcn/ui.

## Product context

macrame-school is an **international product — not for users in Russia**.
Audience: craftswomen learning macramé through online master-classes —
mostly non-technical women, often on mobile, a large share on iOS.
Implications:

- No RU-specific integrations (no Yandex/VK OAuth, no Yandex-only flows).
  `packages/storage` predates this; prefer the S3-compatible path for new work.
- Auth is Google OAuth, email OTP (passwordless), and email + password.
  Low-friction methods matter more than password complexity rules. Pinterest
  OAuth was rejected (its API does not return user emails) and Sign in with
  Apple was dropped (paid developer account + secret rotation burden).
- UI copy and emails should be simple, warm, non-technical; English-first
  (i18n for other locales may follow).

## Commands

Run from the repo root. **Use `bun run <script>` for `build` and `test`**: bare
`bun build` / `bun test` invoke Bun's built-in bundler / test runner, not the
package scripts.

```bash
bun dev                  # Next.js app on :3000 (turbo watch, @thestariva/admin + deps)
bun jobs:dev             # Trigger.dev dev server; needs CLI login
bun jobs:deploy          # deploy Trigger.dev tasks to production
bun video:worker         # poll processing lessons and build video/audio HLS locally
bun run build            # turbo build of everything
bun typecheck            # tsc across all workspaces (needs ^build)
bun check                # biome lint + format check
bun check:fix            # biome auto-fix (lint + format)
bun test                 # Bun's test runner over all *.test.ts (fast)
bun test packages/api    # single package / file
bun lint:ws              # sherif: workspace package.json consistency
bun lint:deps            # knip: unused files / deps, unlisted deps
bun e2e                  # Playwright (apps/admin/e2e); needs Postgres + db:migrate
```

Scope turbo to one workspace with `-F`: `bun turbo typecheck -F @thestariva/api`.

Database / auth (need `.env` with `POSTGRES_URL`; local services via
`docker compose up -d` — Postgres :5432, MinIO :9001/:9002, inbucket :9000):

```bash
bun db:generate          # schema diff → new SQL migration in packages/db/migrations
bun db:migrate           # apply pending migrations (local, CI e2e, production);
                         # src/scripts/migrate.ts, not drizzle-kit (prints DB errors)
bun db:check             # offline consistency check of migrations (CI runs it)
bun db:baseline          # one-off: adopt a DB created by db:push, then db:migrate
bun db:push              # throwaway prototyping only — never on shared DBs
bun auth:generate        # regenerate Better Auth schema from config
```

## Before declaring work done

`bun check:fix && bun lint:deps && bun typecheck && bun test` — the same
gates as CI (`.github/workflows/ci.yml`: biome, sherif, knip, then
`turbo run build --affected` followed by `turbo run typecheck test --affected`;
a separate job migrates a fresh Postgres and runs Playwright). Schema edits
also need `bun db:generate` —
CI fails if `src/schema` has changes with no committed migration.

## Layout

```
apps/admin          Next.js 16 App Router (RSC). Admin panel. Serves the API itself.
  src/app/api/orpc  oRPC HTTP handler    src/app/api/auth  Better Auth handler
  src/orpc/server.ts  RSC caller `api` (server-only)
  src/orpc/react.tsx  browser client + `orpc` TanStack Query utils
  src/proxy.ts      optimistic auth redirect (Next 16 "proxy", ex-middleware)
packages/api        oRPC procedures + router (`appRouter`)
packages/auth       Better Auth `initAuth()` — single source of auth config
packages/config     @t3-oss/env-core `env`, structured `logger`, `paths`
packages/db         Drizzle schema, env-aware client (node-postgres / Neon HTTP)
packages/emails     React Email templates + send (Resend)
packages/storage    Object storage — Yandex Cloud (primary), S3/MinIO fallback
packages/jobs       Trigger.dev tasks + dispatch helpers + local video worker
packages/ui         shadcn/ui components (Base UI), `cn`
packages/validators shared Zod form schemas (+ bun:test tests)
tooling/*           shared tsconfig, tailwind theme, GitHub Action setup
```

Packages that compile to `dist/` (`config`, `emails`, `storage`) must be built
before dependents typecheck — turbo's `^build` handles this; if you edit them
and run `tsc` by hand, build them first.

## Conventions

- TypeScript strict with `noUncheckedIndexedAccess` and `verbatimModuleSyntax`:
  use `import type` for type-only imports (Biome enforces `useImportType`).
- Biome style: 2 spaces, double quotes, semicolons, trailing commas, 80 cols.
  `packages/ui` and `tooling` are excluded from Biome — don't reformat them.
- Files kebab-case; components PascalCase; functions camelCase.
- Keep hand-written source files under ~500 lines: split large components /
  modules into smaller files instead of growing them. This is a guideline for
  our own code, not a hard gate — vendored/library code (e.g.
  `packages/ui/src/components/reui/*`), generated files, and translation/data
  tables are exempt, as are pre-existing files you are only making a small
  edit to. Don't shrink a file by adding abstraction that hurts readability.
- Internal imports use workspace names (`@thestariva/db`, `@thestariva/ui`); inside
  `apps/admin` use the `~/` alias for `src/`.
- Server Components by default; add `"use client"` only when needed.
- Next config: **Cache Components** (PPR), `typedRoutes`, `reactCompiler`.
  Request-time reads (`getSession()`, `api.*` from `~/orpc/server`,
  `headers()`, `cookies()`) go in an async component inside `<Suspense>` —
  never at a layout's top level (see `(dashboard)/layout.tsx`,
  `settings/page.tsx`); the build fails otherwise. No route segment configs
  (`dynamic`, `runtime`, `revalidate`): cache with `"use cache"`. Remove
  `dynamic = "force-dynamic"`; `dynamic = "force-static"` requires a separate
  migration. Replace `revalidate` with `cacheLife` inside a `"use cache"`
  scope. `runtime = "edge"` is unsupported; remove it and use the default
  Node.js runtime. Links and `router.push` are route-checked (`bun typecheck`
  runs `next typegen`). No `Math.random()`/`Date.now()` in render of
  prerendered components.
  Don't hand-write `useMemo`/`useCallback` for performance.
- Env vars: add to the Zod schema in `packages/config/src/env.ts` (or
  `apps/admin/src/env.ts` for app-only / `NEXT_PUBLIC_*`), to `runtimeEnv`, to
  `.env.example`, and to `globalEnv` in `turbo.json` if it affects builds.
  Never read `process.env` directly in new code.
- Log with `logger` from `@thestariva/config`, not `console.log`. Lines inside a
  request carry `trace_id` / `span_id` from the active OpenTelemetry span.
  Tracing is wired in `apps/admin/src/instrumentation.ts` (`@vercel/otel` +
  `ORPCInstrumentation` from `@orpc/opentelemetry`, the v2 beta of
  `@orpc/otel`): every oRPC call gets spans under Next's request span. Set
  `OTEL_EXPORTER_OTLP_ENDPOINT` to ship them; Vercel collects them itself.
- Conventional Commits: `feat(api): …`, `fix(db): …`.

## Key patterns

- **New API procedure**: one file per procedure under
  `packages/api/src/routers/<domain>/`, built from `publicProcedure`,
  `protectedProcedure`, or `adminProcedure` (`packages/api/src/orpc.ts`),
  exported through the domain `index.ts` and wired into
  `routers/index.ts`. Clients get types automatically — no codegen.
  Expected failures: `.errors({ NOT_FOUND: { message } })` + `throw
  errors.NOT_FOUND()`, narrowed on the client with `isDefinedError`; not
  `new ORPCError(...)`, which arrives untyped. Use the `/new-api-endpoint` skill.
- **Calling the API**: in RSC `await api.post.list({...})` from
  `~/orpc/server`; in client components
  `useQuery(orpc.post.list.queryOptions({ input }))` from `~/orpc/react`.
- **Schema change**: edit `packages/db/src/schema/<domain>/`, export from the
  domain `index.ts`, then `bun db:generate`, review and commit the SQL in
  `packages/db/migrations/`, and `bun db:migrate`. Use the `/db-change`
  skill. Columns are camelCase in TS, `casing: "snake_case"` in SQL.
  Generated migrations may be hand-edited (e.g. `IF NOT EXISTS`, data
  backfills); never edit or reorder ones already applied anywhere shared.
  PGlite tests (`createTestDb`) run the migrations, not the schema.
- **Admin access**: the `admin` role from Better Auth's admin plugin
  (`authClient.admin.setRole`, bans, impersonation under
  `/api/auth/admin/*`). `ADMIN_EMAILS` is the bootstrap list: those accounts
  get the role on sign-up / sign-in and always pass `adminProcedure`. Role
  checks live in `@thestariva/auth/roles` (no better-auth import — usable from
  `@thestariva/api`).
- **Background jobs** (Trigger.dev, `packages/jobs`): declare `task()`s in
  `src/trigger/`; `trigger.config.ts` is the project/build configuration.
  App code imports only `@thestariva/jobs` (e.g. `dispatchEmail`). Dispatchers
  call `tasks.trigger` with type-only task imports, so Next.js bundles never
  include the task implementations. Without `TRIGGER_SECRET_KEY`,
  `@thestariva/jobs` runs the work inline. Task inputs must be JSON — emails
  travel as `TemplateEmail` (`template` + `props`, see
  `packages/emails/templates.ts`). Deployed Trigger.dev runs execute outside
  Vercel, so database/storage/email/Boosty env vars must also exist in the
  Trigger.dev environment. Lesson video transcoding can be diverted from
  Trigger.dev with `VIDEO_TRANSCODE_MODE=local`: completed uploads remain
  `processing` as the queue state, and `bun video:worker` on the owner's
  machine polls Postgres and runs the same ffmpeg pipeline locally. Lesson
  videos are video-only HLS renditions; the original Russian audio and uploaded
  MP3 voice-overs become alternate audio renditions, so adding a language
  reuses the video segments. The worker needs the target environment's
  `POSTGRES_URL` and R2/S3 credentials; for a separate env file run
  `bun --env-file=.env.production video:worker`).
- `@thestariva/api` stays free of the concrete `Auth` type: callers resolve the
  session via `auth.api.getSession` and pass it into `createORPCContext`.
- **Testing procedures**: `call(procedure, input, { context })` from
  `@orpc/server` against an in-memory PGlite DB — `setupTestApi()` and
  `createSession()` in `packages/api/test/helpers.ts` (built on
  `createTestDb()` from `@thestariva/db/testing`). See `routers/post/post.test.ts`.
  `packages/api/test/setup.ts` is preloaded via `bunfig.toml` (root and
  package) to pin env before modules read it.

## Gotchas

- With `skipValidation` (CI) t3-env never applies Zod `.default()`s — treat
  every env var as potentially undefined in code paths that run in CI builds.
- `apps/web` prerenders the public catalog at build time (`"use cache"` runs
  during static generation), so `next build` needs a reachable, migrated
  Postgres — the CI `check` job spins one up like the `e2e` job.
- `.env` lives at the repo root; package scripts load it with
  `bun --env-file=../../.env`. Never commit it or print its values.
- `src/proxy.ts` is only an optimistic redirect — always enforce auth in the
  procedure / page (`protectedProcedure`, session check).
- oRPC is pinned to `2.0.0-beta.*` (npm `beta` tag; plain installs get v1).
  v2 docs: https://orpc.dev. `RPCLink` takes `origin` + path-only `url`, and
  `RPCHandler` rejects GET by default. v1 clients can't talk to a v2 server.
- `README.md` mentions `apps/admin-server` and `apps/docs`; they are not in this
  repo. `CONTRIBUTING.md` still says tRPC in places — the API is oRPC.
- Windows dev machine is common here: prefer cross-platform scripts (Bun/TS)
  over bash-only one-liners in package scripts and hooks.
- Bun uses the **isolated** linker (`bunfig.toml`): a package can only import
  what its own `package.json` declares. "Cannot find module" after adding an
  import means a missing dependency, not a broken install. PostCSS plugins
  resolve from `apps/admin`, so `@tailwindcss/postcss` is declared there too.
- Test files (`*.test.ts`) are excluded from package `tsconfig`s, so
  `bun typecheck` does not cover them.
