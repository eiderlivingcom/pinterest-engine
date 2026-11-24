# Pinterest Engine -- Development Roadmap

## Phase Overview

| Phase | Name                        | Dependencies       | Estimated Effort |
|-------|-----------------------------|--------------------|-----------------:|
| 00    | Repository & Architecture   | None               | Assessment only  |
| 01    | Core Foundation             | Phase 00           | Large            |
| 02    | Campaign Management         | Phase 01           | Medium           |
| 03    | Autonomous Research Engine  | Phase 02           | Large            |
| 04    | Chrome Research Extension   | Phase 01, 02       | Medium           |
| 05    | Prompt Studio               | Phase 02           | Medium           |
| 06    | AI Image Generation         | Phase 05           | Large            |
| 07    | Google Drive Integration    | Phase 06           | Medium           |
| 08    | Pinterest SEO Engine        | Phase 03, 06       | Medium           |
| 09    | Pin Management Dashboard    | Phase 07, 08       | Medium           |
| 10    | Pinterest Publishing        | Phase 09           | Large            |
| 11    | Chrome Publishing Assistant | Phase 04, 10       | Medium           |
| 12    | Google Sheets Integration   | Phase 07           | Small            |
| 13    | Analytics Dashboard         | Phase 10           | Medium           |
| 14    | Production Readiness        | All phases         | Medium           |

---

## Phase 00 -- Repository & Architecture (Current)

**Status:** In Progress

**Deliverables:**
- [x] Repository inspection
- [x] PROJECT_ARCHITECTURE.md
- [x] DATABASE_SCHEMA.md
- [x] INTEGRATIONS.md
- [x] DEVELOPMENT_ROADMAP.md
- [ ] TASK_TRACKER.md
- [ ] CHANGELOG.md
- [ ] Project directory structure

**Acceptance:** All documents reviewed and approved.

---

## Phase 01 -- Core Foundation

**Goal:** Runnable monorepo with auth, database, Redis, background jobs, and basic UI shell.

**Tasks:**
1. Initialize pnpm monorepo workspace.
2. Set up Next.js app (apps/web) with Tailwind, shadcn/ui.
3. Set up NestJS app (apps/api) with Swagger.
4. Set up Prisma in packages/db with MariaDB connection.
5. Set up shared types in packages/shared.
6. Create docker-compose.yml for MariaDB + Redis.
7. Implement user registration and login (email/password, JWT).
8. Implement workspace creation and member management.
9. Implement auth middleware and guards.
10. Set up BullMQ connection and a test worker.
11. Set up Sentry integration (configurable, optional).
12. Create the sidebar navigation shell in Next.js.
13. Create basic dashboard page (empty state).
14. Create settings pages (placeholder).
15. Write initial Prisma schema (users, workspaces, settings).
16. Run first migration.
17. Add health-check and version endpoints.

**Acceptance:**
- User can register, log in, create a workspace.
- API serves Swagger docs.
- BullMQ processes a test job.
- Frontend renders with sidebar navigation.
- Database migrations run cleanly.

---

## Phase 02 -- Campaign Management

**Goal:** Full campaign CRUD with status management.

**Tasks:**
1. Add campaign tables to Prisma schema.
2. Create CampaignModule in NestJS.
3. Implement campaign CRUD endpoints.
4. Implement campaign status transitions (draft, active, paused, completed, archived).
5. Implement campaign duplication.
6. Add campaign Autopilot flag and configuration.
7. Create campaign list page in Next.js.
8. Create campaign creation form with Zod validation.
9. Create campaign detail page with tabs.
10. Create campaign settings/edit form.
11. Add Pinterest account selector (placeholder, populated later).
12. Add Google Drive folder selector (placeholder, populated later).

**Acceptance:**
- User can create, edit, delete, duplicate, archive campaigns.
- Campaign detail page shows all tabs (content added in later phases).
- Status transitions work correctly.
- Autopilot toggle saves configuration.

---

## Phase 03 -- Autonomous Research Engine

**Goal:** Six-agent research system that discovers and qualifies keywords.

**Tasks:**
1. Add research tables to Prisma schema (research_runs, tasks, keywords, observations, boards).
2. Create ResearchModule in NestJS.
3. Implement Research Orchestrator service.
4. Implement Agent 1: Research Planner.
5. Implement Agent 2: Pinterest Autocomplete adapter.
6. Implement Agent 3: Public Pin Research adapter.
7. Implement Agent 4: Board Discovery service.
8. Implement Agent 5: AI Keyword Expansion (Gemini/OpenAI).
9. Implement Agent 6: Quality & Matching service.
10. Implement keyword scoring with configurable weights.
11. Implement keyword deduplication (exact + semantic).
12. Implement board-keyword matching.
13. Create BullMQ job for research execution.
14. Create BullMQ repeatable job for 24-hour refresh.
15. Create research dashboard in Next.js (keyword list, scores, sources).
16. Create board discovery page.
17. Create keyword-board mapping UI.

**Acceptance:**
- Starting a campaign triggers research.
- Research discovers keywords from multiple sources.
- Keywords are scored and deduplicated.
- Up to 100 qualified keywords saved per campaign.
- 24-hour refresh job runs.
- Research results visible in campaign detail.

---

## Phase 04 -- Chrome Research Extension

**Goal:** Manifest V3 extension for Pinterest research assistance.

**Tasks:**
1. Initialize extension project (apps/extension).
2. Create Manifest V3 configuration.
3. Implement service worker for backend communication.
4. Implement JWT-based auth with backend.
5. Create popup UI with React (connection status, campaign selector).
6. Implement Pinterest.com content script.
7. Implement keyword collection from visible search suggestions.
8. Implement Pin title/URL collection.
9. Implement board title/URL collection.
10. Implement "Save to Campaign" action.
11. Create extension device registration API.
12. Create collected items API.
13. Create extension management page in web app.

**Acceptance:**
- Extension authenticates with backend.
- User can collect keywords/Pins/boards from Pinterest.
- Collected items appear in campaign research.
- Extension popup shows collection counts.

---

## Phase 05 -- Prompt Studio

**Goal:** Reusable image prompt template management.

**Tasks:**
1. Add prompt tables to Prisma schema.
2. Create PromptModule in NestJS.
3. Implement prompt CRUD endpoints.
4. Implement prompt versioning.
5. Implement reference image upload (temp storage before Drive).
6. Implement campaign-prompt assignment.
7. Create Prompt Studio page in Next.js.
8. Create prompt editor form.
9. Create reference image management UI.
10. Create campaign prompt selector.

**Acceptance:**
- User can create, edit, duplicate prompt templates.
- Reference images can be attached to prompts.
- Prompts can be assigned to campaigns (20-30 per campaign).
- Prompt versions are tracked.

---

## Phase 06 -- AI Image Generation

**Goal:** Generate images using Gemini and OpenAI with job queue.

**Tasks:**
1. Add generation tables to Prisma schema.
2. Create GenerationModule in NestJS.
3. Implement AI provider adapter interface.
4. Implement Gemini image generation adapter.
5. Implement OpenAI image generation adapter.
6. Implement generation job BullMQ queue.
7. Implement batch generation (one job per prompt-keyword pair).
8. Implement controlled concurrency.
9. Implement job retry handling.
10. Implement cost tracking per generation.
11. Implement individual regeneration.
12. Create image generation page in Next.js.
13. Create generation progress dashboard.
14. Create generation history view.

**Acceptance:**
- User triggers generation for a campaign.
- One job per prompt, with keyword assignment.
- Images generate via Gemini or OpenAI (requires API key).
- Failed jobs retry with backoff.
- Cost is tracked per generation.
- Without API keys: adapter validates config, returns clear error.

---

## Phase 07 -- Google Drive Integration

**Goal:** OAuth connection, folder management, image upload/retrieval.

**Tasks:**
1. Add Drive tables to Prisma schema.
2. Create DriveModule in NestJS.
3. Implement Google OAuth 2.0 flow.
4. Implement token storage and refresh.
5. Implement folder browser/selector.
6. Implement automatic campaign subfolder creation.
7. Implement image upload to Drive.
8. Implement resumable upload for large files.
9. Implement file retrieval (download for publishing).
10. Implement Shared Drive support.
11. Implement file integrity tracking.
12. Integrate with generation pipeline (auto-upload after generation).
13. Create Google Drive settings page.
14. Create Drive folder browser UI.
15. Create Drive status indicators on images.

**Acceptance:**
- User connects Google account.
- User selects or creates Drive folders.
- Generated images upload to Drive automatically.
- Drive file IDs stored in database.
- Images retrievable for publishing.

---

## Phase 08 -- Pinterest SEO Engine

**Goal:** Generate unique titles, descriptions, alt text per Pin.

**Tasks:**
1. Create SeoModule in NestJS.
2. Implement title generation service (Gemini/OpenAI).
3. Implement description generation service.
4. Implement alt text generation.
5. Implement keyword allocation (spread keywords across Pins).
6. Implement SEO validation (duplicates, length, keyword stuffing).
7. Implement board matching for each Pin.
8. Create BullMQ job for batch SEO generation.
9. Create SEO review page in Next.js.
10. Create inline editing for titles/descriptions.

**Acceptance:**
- Each generated image gets unique SEO content.
- Titles and descriptions are distinct across Pins in a campaign.
- Validation catches duplicates, missing fields, keyword stuffing.
- SEO content editable by user.

---

## Phase 09 -- Pin Management Dashboard

**Goal:** Creative workspace for reviewing and managing Pins.

**Tasks:**
1. Add pin tables to Prisma schema.
2. Create PinModule in NestJS.
3. Implement Pin CRUD and approval endpoints.
4. Create Pin gallery view (grid with image cards).
5. Create Pin detail/edit modal.
6. Implement approval workflow (approve, reject).
7. Implement bulk approval.
8. Implement bulk scheduling.
9. Implement regeneration trigger from Pin view.
10. Create filtering and sorting (by status, board, keyword).

**Acceptance:**
- User sees all campaign Pins in a gallery.
- Each card shows image, title, board, status.
- User can approve/reject individually or in bulk.
- Rejected Pins cannot be published.

---

## Phase 10 -- Pinterest Publishing

**Goal:** Publish Pins via Pinterest API with scheduling.

**Tasks:**
1. Add publishing tables to Prisma schema.
2. Create PublishingModule in NestJS.
3. Implement Pinterest OAuth 2.0 flow.
4. Implement Pinterest account connection.
5. Implement board sync from Pinterest API.
6. Implement Pin creation via Pinterest API.
7. Implement publishing queue with BullMQ.
8. Implement internal scheduling calendar.
9. Implement scheduler worker (respects time windows, limits).
10. Implement duplicate prevention.
11. Implement retry handling with exponential backoff.
12. Implement publishing logs and audit trail.
13. Create publishing calendar page in Next.js.
14. Create Pinterest account management page.
15. Create publishing queue dashboard.

**Acceptance:**
- User connects Pinterest account.
- Boards sync from Pinterest.
- Approved Pins can be scheduled.
- Scheduler publishes Pins respecting configured limits.
- Published Pins tracked with Pinterest Pin ID and URL.
- Without Pinterest API access: clear status shown.

---

## Phase 11 -- Chrome Publishing Assistant

**Goal:** Extension helps with native Pinterest publishing.

**Tasks:**
1. Add publishing section to extension popup.
2. Implement pending/approved Pin display.
3. Implement image preparation and download.
4. Implement metadata copy (title, description).
5. Implement board selection assistance.
6. Implement native scheduling workflow hints.
7. Implement completion confirmation flow.
8. Send publishing status to backend.

**Acceptance:**
- Extension shows Pins ready for publishing.
- User can copy metadata and prepare images.
- Completion confirmation updates backend status.

---

## Phase 12 -- Google Sheets Integration

**Goal:** Import/export campaign data to Sheets.

**Tasks:**
1. Add Sheets tables to Prisma schema.
2. Create SheetsModule in NestJS.
3. Implement Sheets connection (uses existing Google OAuth).
4. Implement campaign import from Sheet.
5. Implement campaign data export to Sheet.
6. Implement batch operations for efficiency.
7. Implement conflict resolution for bidirectional sync.
8. Create Sheets integration page in Next.js.

**Acceptance:**
- User connects a Google Sheet.
- Campaign data exports to Sheet.
- Campaign import from Sheet creates campaigns.
- Conflict handling for bidirectional sync.

---

## Phase 13 -- Analytics Dashboard

**Goal:** Pinterest performance metrics and AI recommendations.

**Tasks:**
1. Add analytics tables to Prisma schema.
2. Create AnalyticsModule in NestJS.
3. Implement Pinterest analytics collection (via API).
4. Implement metrics aggregation (by campaign, keyword, board, prompt).
5. Implement AI recommendation engine.
6. Create analytics dashboard in Next.js.
7. Create campaign performance charts.
8. Create keyword performance table.
9. Create board comparison view.
10. Create AI recommendations panel.

**Acceptance:**
- Analytics collected for published Pins (where API permits).
- Dashboard shows metrics by campaign, keyword, board.
- AI generates actionable recommendations from real data.

---

## Phase 14 -- Production Readiness

**Goal:** Security hardening, optimization, deployment.

**Tasks:**
1. Security audit (OWASP top 10 checklist).
2. Input validation audit.
3. Rate limiting on all public endpoints.
4. CSRF protection.
5. SSRF protection for URL fetching.
6. File upload validation (MIME, size).
7. AI prompt injection protection.
8. Performance optimization (database queries, caching).
9. Error monitoring verification (Sentry).
10. Create xCloud deployment script.
11. Create environment variable documentation.
12. Create user documentation.
13. End-to-end test of complete workflow.

**Acceptance:**
- All 20 steps of the acceptance workflow pass.
- No critical security issues.
- Application deploys to xCloud.
- Error monitoring active.

---

## Campaign Autopilot (Integrated across phases)

Autopilot chains research -> generation -> upload -> SEO -> queue -> publish.
It is not a separate phase but a flag that enables automatic progression.

Implementation points:
- Phase 02: Autopilot flag and config on campaign.
- Phase 03: Research completion triggers generation (if autopilot).
- Phase 06: Generation completion triggers upload (if autopilot).
- Phase 07: Upload completion triggers SEO (if autopilot).
- Phase 08: SEO completion creates Pins and queues them (if autopilot).
- Phase 10: Queue processes Pins according to schedule (if autopilot).

Autopilot can be configured with human-review gates at any step.
