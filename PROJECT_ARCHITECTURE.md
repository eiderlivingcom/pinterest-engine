# Pinterest Engine -- Project Architecture

## Overview

Pinterest Engine is an AI-powered Pinterest marketing automation platform.
It automates keyword research, image generation, SEO content creation,
Google Drive storage, and Pin publishing with optional Campaign Autopilot.

## Repository Assessment

**Existing code:** None. Greenfield project.

**Reusable patterns from adjacent projects:**
- MariaDB via mysql2 (ECOMOS, KEIO)
- Node.js ESM servers (AiStudio, base/app)
- xCloud deployment scripts (AiStudio, ECOMOS, base)
- Vite + React frontends (base/app)
- Chrome extension patterns (Extensions/ETSY SCR, Extensions/SHOPIFY UPLOADER)

**Decision:** Follow the prompt specification (Next.js, NestJS, Prisma, Redis/BullMQ)
rather than replicating the lighter patterns, because this project demands
background job scheduling, modular service boundaries, and OpenAPI documentation.

## Architecture Type

Modular monorepo with three deployable applications sharing types and database access.

```
pinterest-engine/
  apps/
    web/              # Next.js 15 frontend (React, TypeScript, Tailwind, shadcn/ui)
    api/              # NestJS backend (REST, Swagger, BullMQ workers)
    extension/        # Chrome Manifest V3 extension (React, TypeScript)
  packages/
    shared/           # Shared TypeScript types, constants, Zod schemas
    db/               # Prisma schema, client, migrations
  docs/               # Architecture, schema, integration, roadmap documents
  docker/             # docker-compose for MariaDB, Redis (local dev)
```

## Application Boundaries

### apps/web (Next.js Frontend)

- Server-side rendering for initial page loads
- Client-side React for interactive dashboards
- TanStack Query for server state
- Zod validation on form inputs
- shadcn/ui component library with Lucide icons
- Light/dark mode via Tailwind
- Communicates exclusively with apps/api over REST

### apps/api (NestJS Backend)

- Modular NestJS services, one module per product domain
- REST endpoints with Swagger/OpenAPI docs
- Prisma ORM for MariaDB
- BullMQ for background jobs (research, generation, publishing)
- Redis for queue storage, caching, rate-limit counters
- Google OAuth 2.0 for Drive and Sheets
- Pinterest OAuth 2.0 for publishing and analytics
- Gemini and OpenAI adapters for AI generation
- Sentry for error monitoring
- Structured JSON logging

### apps/extension (Chrome Extension)

- Manifest V3, service worker background script
- React popup UI
- Content scripts for Pinterest.com
- Authenticates with apps/api using short-lived JWT tokens
- Sends collected research data to backend
- Receives approved Pins for publishing assistance

### packages/shared

- TypeScript interfaces for API request/response contracts
- Zod schemas reused by web and api
- Constants (status enums, scoring weights, limits)
- No runtime dependencies

### packages/db

- Prisma schema (single source of truth for database)
- Generated Prisma client
- Migration files
- Seed scripts

## Key Design Decisions

1. **Prisma with MariaDB:** Prisma supports MariaDB via the mysql connector.
   All migrations are version-controlled. Workspace isolation via foreign keys.

2. **BullMQ over cron:** Research refresh, image generation, and publishing
   all run as BullMQ jobs with retry, concurrency limits, and dead-letter queues.
   A single repeatable job triggers the 24-hour research refresh.

3. **Google Drive as image store:** Generated images are uploaded to Drive,
   not stored in the database or local filesystem. The database stores
   Drive file IDs. Publishing retrieves images from Drive via API.

4. **Provider abstraction:** AI image and text generation use an adapter
   interface. Gemini and OpenAI are independent implementations.
   Adding a provider requires only a new adapter, no core changes.

5. **Chrome extension shares backend:** The extension authenticates with the
   same NestJS API. No separate keyword database. Research collected via
   the extension is validated and saved through the same service layer.

6. **Campaign Autopilot:** A campaign-level flag that enables a chained
   BullMQ pipeline: research -> generation -> upload -> SEO -> queue -> publish.
   Each step triggers the next on completion. Human review gates are configurable.

## Module Map

| Module                  | NestJS Module         | Key Services                              |
|-------------------------|-----------------------|-------------------------------------------|
| Auth & Workspaces       | AuthModule            | AuthService, WorkspaceService             |
| Campaigns               | CampaignModule        | CampaignService, AutopilotService         |
| Pinterest Research      | ResearchModule        | ResearchOrchestrator, 6 agent services    |
| Board Discovery         | BoardModule           | BoardDiscoveryService, BoardMatchService  |
| Prompt Studio           | PromptModule          | PromptService, ReferenceImageService      |
| AI Image Generation     | GenerationModule      | GeminiAdapter, OpenAIAdapter, GenQueue    |
| Google Drive            | DriveModule           | DriveAuthService, DriveUploadService      |
| Pinterest SEO           | SeoModule             | TitleGenerator, DescriptionGenerator      |
| Pin Management          | PinModule             | PinService, ApprovalService               |
| Publishing              | PublishingModule      | PublishService, SchedulerService          |
| Google Sheets           | SheetsModule          | SheetsImport, SheetsExport, SyncService   |
| Analytics               | AnalyticsModule       | MetricsCollector, RecommendationEngine    |
| Settings & Integrations | SettingsModule        | ProviderSettingsService, UsageService     |

## Deployment Target

xCloud (consistent with user's existing deployment pattern).
Deployment script at `xcloud/deploy.sh`.

## Infrastructure Requirements (Local Dev)

- Node.js >= 22
- MariaDB 10.11+
- Redis 7+
- pnpm (monorepo workspace manager)
