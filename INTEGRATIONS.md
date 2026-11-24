# Pinterest Engine -- Integration Dependencies

## External API Integrations

### 1. Pinterest API (v5)

**Purpose:** Board management, Pin creation, Pin analytics, account info.

**Auth:** OAuth 2.0 (authorization code flow).

**Required scopes:**
- `boards:read` -- list and read boards
- `boards:write` -- create/update boards
- `pins:read` -- read Pins and analytics
- `pins:write` -- create/update Pins
- `user_accounts:read` -- read account info

**Credentials needed:**
- Pinterest App ID
- Pinterest App Secret
- Redirect URI configured in Pinterest developer console

**Rate limits:** Pinterest enforces per-app and per-user rate limits.
The publishing worker must respect these with exponential backoff.

**Documentation:** https://developers.pinterest.com/docs/api/v5/

**Risk:** Pinterest API access requires application review for production use.
Development-mode access is limited to the app creator's account.

---

### 2. Google Gemini API

**Purpose:** AI image generation, text generation (keyword expansion, SEO content).

**Auth:** API key.

**Models:**
- Image generation: Imagen 3 (via Gemini API)
- Text generation: Gemini 2.0 Flash or Gemini 1.5 Pro

**Credentials needed:**
- Google AI Studio API key (per workspace)

**Rate limits:** Varies by model and tier.
Generation jobs must use controlled concurrency.

**Documentation:** https://ai.google.dev/docs

---

### 3. OpenAI API

**Purpose:** Alternative AI image generation, text generation.

**Models:**
- Image generation: DALL-E 3, gpt-image-1
- Text generation: GPT-4o, GPT-4o-mini

**Credentials needed:**
- OpenAI API key (per workspace)

**Rate limits:** Per-organization, varies by tier.

**Documentation:** https://platform.openai.com/docs

---

### 4. Google Drive API (v3)

**Purpose:** Image storage, folder management, file retrieval for publishing.

**Auth:** OAuth 2.0 (authorization code flow).

**Required scopes:**
- `https://www.googleapis.com/auth/drive.file` -- files created/opened by the app
- `https://www.googleapis.com/auth/drive.readonly` -- read access for folder browsing

**Credentials needed:**
- Google Cloud OAuth 2.0 Client ID
- Google Cloud OAuth 2.0 Client Secret
- Redirect URI

**Features used:**
- File upload (simple and resumable)
- File download (export media)
- Folder creation
- File metadata
- Shared Drive support (`supportsAllDrives` flag)

**Documentation:** https://developers.google.com/drive/api/v3/reference

---

### 5. Google Sheets API (v4)

**Purpose:** Campaign data import/export, two-way sync.

**Auth:** Shared Google OAuth 2.0 connection (same as Drive).

**Additional scope:**
- `https://www.googleapis.com/auth/spreadsheets`

**Features used:**
- Read ranges
- Write ranges
- Batch updates
- Append values
- Sheet management

**Documentation:** https://developers.google.com/sheets/api/reference/rest

---

### 6. Pinterest Research Sources

**Purpose:** Keyword discovery, autocomplete suggestions, public Pin research.

**Approach:** Configurable adapter interface.

**Planned adapters:**
1. **Pinterest Autocomplete** -- search suggestions via public endpoints (must comply with ToS)
2. **Public Pin observation** -- collect titles/descriptions from visible Pins
3. **Pinto API** (optional) -- if available as a research data provider
4. **AI-based expansion** -- Gemini/OpenAI generate related keywords

**Risk:** Pinterest does not publish a public autocomplete API.
The research adapter must be designed so providers can be swapped or disabled.
No adapter may bypass authentication, rate limits, or CAPTCHAs.

---

## Infrastructure Dependencies

### 7. MariaDB 10.11+

**Purpose:** Primary data store.

**Connection:** Standard MySQL protocol via Prisma.

**Local dev:** Docker container.

**Production:** Managed MariaDB on xCloud or external.

---

### 8. Redis 7+

**Purpose:** BullMQ queue backend, caching, rate-limit counters.

**Local dev:** Docker container.

**Production:** Managed Redis or self-hosted on xCloud.

---

### 9. Sentry

**Purpose:** Error monitoring, performance tracing.

**Credentials needed:**
- Sentry DSN (backend)
- Sentry DSN (frontend, optional)

**Risk:** None. Optional in development, recommended for production.

---

## Credential Summary

| Integration      | Credential Type       | Storage Location      | Required For Phase |
|------------------|-----------------------|-----------------------|-------------------|
| Pinterest API    | OAuth Client ID/Secret| Environment variables | Phase 10          |
| Google Gemini    | API Key               | Encrypted in DB       | Phase 06          |
| OpenAI           | API Key               | Encrypted in DB       | Phase 06          |
| Google Drive     | OAuth Client ID/Secret| Environment variables | Phase 07          |
| Google Sheets    | (shared with Drive)   | (shared with Drive)   | Phase 12          |
| Sentry           | DSN                   | Environment variables | Phase 14          |
| MariaDB          | Connection string     | Environment variables | Phase 01          |
| Redis            | Connection URL        | Environment variables | Phase 01          |

## Encryption

All API keys stored in the database (AI providers, Pinterest tokens, Google tokens)
must be encrypted at rest using AES-256-GCM.

The encryption key is stored as an environment variable, never in the database.

## Token Refresh

Both Google and Pinterest OAuth tokens expire.
The backend must implement automatic token refresh before expiry.
If refresh fails, mark the connection as inactive and notify the user.
