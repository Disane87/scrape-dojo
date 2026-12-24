# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Scrape Dojo is a full-stack web scraping and browser automation platform. Users define scrapes declaratively using JSON/JSONC configurations. The platform executes them via Puppeteer with scheduling, secrets management, and real-time monitoring.

## Monorepo Structure

- **Build system**: Nx 23 with pnpm
- `apps/api/` — NestJS 11 backend (TypeScript, port 3000)
- `apps/ui/` — Angular 22 frontend (TypeScript, Vite, Tailwind CSS 4)
- `apps/docs/` — Astro Starlight documentation site (`de/` + `en/`)
- `libs/shared/` — Shared types/interfaces (`@scrape-dojo/shared` via tsconfig paths)
- `config/sites/` — Scrape configuration files (.jsonc)

## Common Commands

```bash
# Development (runs both API and UI)
pnpm start

# Individual apps
pnpm start:api          # NestJS backend
pnpm start:ui           # Angular frontend (proxies /api to localhost:3000)
pnpm start:api:debug    # API with Node inspector

# Build
pnpm build              # All apps
pnpm build:api
pnpm build:ui

# Testing
pnpm test               # All tests
pnpm test:api           # API tests only
pnpm test:ui            # UI tests only
pnpm test:watch         # Watch mode
pnpm test:e2e           # E2E tests
pnpm test:coverage      # Coverage report

# Linting
pnpm lint               # All projects
pnpm lint:fix           # Auto-fix

# Run a single test file (vitest)
npx nx test api -- --testPathPattern="path/to/file"

# Code generation
pnpm create:schema      # Create config/scrapes.schema.json from the action catalogue
```

## Architecture

### Backend (NestJS API)

The API uses a modular NestJS architecture:

- **ScrapeModule** — Core orchestration: loads JSONC configs, manages runs/steps/actions, emits real-time events
- **ActionHandler** (`src/action-handler/`) — Pluggable action system with ~30 actions (navigate, click, type, extract, loop, transform, etc.). Each action is a separate file in `actions/`. New actions follow the factory pattern via `action.factory.ts`
- **DatabaseModule** — TypeORM with multi-DB support (SQLite via sql.js default, MySQL, PostgreSQL). Entities: Run, RunStep, RunAction, RunLog, ScrapeData, ScrapeSchedule, SecretEntity, VariableEntity, UserEntity
- **AuthModule** — JWT + local strategy, OIDC/SSO, MFA/TOTP, API keys. Auth is conditionally enabled via `SCRAPE_DOJO_AUTH_ENABLED` env var. JwtAuthGuard is registered as a global guard when auth is enabled
- **EventsModule** — Server-Sent Events for real-time scrape status updates to the UI
- **SecretsModule** — Encrypted at-rest storage using `SCRAPE_DOJO_ENCRYPTION_KEY`
- **Workflows** (`src/workflows/`) — Create, change, check and run workflow files via `/api/workflows` and the MCP server `/api/mcp`
- **PuppeteerService** — Manages headless Chrome instances with stealth plugin

Global middleware configured in `main.ts`: ValidationPipe (whitelist + transform), Helmet, CORS, rate limiting on auth endpoints.

API routes are all prefixed with `/api`: `/api/scrape`, `/api/workflows`, `/api/mcp`, `/api/auth/*`, `/api/secrets`, `/api/variables`, `/api/files`, `/api/health`, `/api/docs` (Swagger).

### Frontend (Angular UI)

- **Layout**: `layout/shell` (navigation, OTP dialogs, notifications) around the `pages/` (workflows, workflow, runs, variables, connect, logs)
- **Workflow editor**: `workflow-editor/` — `workflow-tree.ts` (pure functions on the definition), `workflow-editor.store.ts` (draft, undo, save), canvas and settings forms generated from the action metadata
- **State**: BehaviorSubject-based store service (`store/store.service.ts`), signals for the editor
- **i18n**: Transloco with English and German (`@jsverse/transloco`)
- **Styling**: Tailwind CSS 4 with Iconify icons
- **Auth**: Guards (authGuard, guestGuard, setupGuard) + HTTP interceptor for JWT
- **Real-time**: ScrapeEventsService subscribes to SSE from backend
- **Routing**: Uses named outlet `modal` for overlay routes (secrets, run dialog, settings, etc.)
- **Dev proxy**: `apps/ui/proxy.conf.json` routes `/api/*` to the backend

### Scrape Configuration

Scrapes are defined as JSONC files in `config/sites/`. Validated against `config/scrapes.schema.json`. Each scrape defines a sequence of actions (navigate, click, extract, loop, etc.) that Puppeteer executes.

### Communication Flow

- **Dev**: UI dev server proxies `/api/*` to NestJS backend
- **Production (Docker)**: Nginx serves Angular SPA, reverse proxies `/api` to API container
- Real-time updates flow via SSE from API EventsModule to UI ScrapeEventsService

## Code Conventions

- **Formatting**: Prettier — single quotes, trailing commas (`.prettierrc`)
- **Linting**: ESLint with @typescript-eslint + prettier plugin. **All new and changed code must be ESLint-conformant** — `npx nx lint api` and `npx nx lint ui` must pass with zero errors before committing. A pre-commit hook (lint-staged + husky) enforces this automatically.
- **ESLint rules to watch for**:
  - Do NOT use the `Function` type — use `(...args: any[]) => any` or `new (...args: any[]) => any` instead
  - Do NOT leave unused imports or variables — remove them or prefix with `_` if required by a signature
  - Do NOT use `require()` in TypeScript — use ES imports. If dynamic `require()` is unavoidable, add `// eslint-disable-next-line @typescript-eslint/no-require-imports`
  - Use `const` instead of `let` when the variable is never reassigned
  - Use LF line endings (not CRLF) — Prettier enforces this
- **Commits**: Conventional Commits are **mandatory**. Enforced locally via commitlint + husky `commit-msg` hook and on PRs via `pr-lint.yml` (validates PR title). Valid types: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`, `revert`. Only `feat` and `fix` trigger a new semantic-release version and Docker build. **Every commit and PR title MUST follow this format** — e.g. `feat: add PUID/PGID support`, `fix(auth): handle expired tokens`
- **TypeScript**: Target ES2021, lenient settings (strictNullChecks=false, noImplicitAny=false)
- **File organization**: Feature-based NestJS modules with controllers/services/entities/dto subdirectories
- **Naming**: camelCase for functions/variables, PascalCase for classes/components

## Environment

Key env vars (see `.env.example` for full list):

- `SCRAPE_DOJO_ENCRYPTION_KEY` — Required, 256-bit hex key for secrets encryption
- `DB_TYPE` — sqlite (default), mysql, or postgres
- `SCRAPE_DOJO_AUTH_ENABLED` — Toggles authentication globally
- `SCRAPE_DOJO_PORT` — API port (default 3000)

## Documentation Requirements

**All user-facing features, environment variables, and configuration changes MUST be documented** in both the Astro docs (`apps/docs/`) and the README before merging. This includes:

- New or changed environment variables → add to `environment-variables.mdx` (EN + DE) and `.env.example`
- New features or behaviors → add/update the relevant guide pages (EN + DE)
- Include practical code/config examples so end users understand what happens
- **Target audience**: Primarily end users (self-hosters, NAS users), developers second
- Both languages (EN + DE) must always be kept in sync

## Docker

Multi-stage builds in `apps/api/Dockerfile` (based on puppeteer image with Chrome) and `apps/ui/Dockerfile` (nginx:alpine). Orchestrated via `docker-compose.yml`. Persistent volumes: `./data`, `./downloads`, `./logs`, `./config`, `./browser-data`.

## Plans

Feature plans and roadmap items are stored in `.claude/plans/`. A central **PRD.md** in that directory describes the complete product technically.

### Plan Management Rules

- **Language**: All plans MUST be written in English
- **Cross-reference**: When working on any task, always check plans for relevance. If work affects a plan, update it accordingly.
- **Current state**: Plans must always reflect the current open/pending state. Remove or update implemented features.
- **PRD**: Keep `PRD.md` updated — move features from "Planned" to "Current" when implemented.
