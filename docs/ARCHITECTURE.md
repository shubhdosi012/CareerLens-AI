# CareerLens AI — Architecture

> Academic class project: this document describes the current repository implementation. Optional integrations require credentials and provider-side configuration; the application also includes deterministic demo behavior.

## 1. System overview

CareerLens AI is a React + TypeScript single-page application backed by an Express API. The API is exposed through the Vercel serverless entry point in `api/[...path].ts`; `server/index.ts` provides a local Express server that serves the built frontend.

```mermaid
flowchart TD
  U[Browser] --> UI[React + TypeScript UI]
  UI --> CTX[AuthContext and CareerDataContext]
  CTX --> LS[(Browser localStorage)]
  UI --> API[Express API /api]
  API --> VALID[Zod request validation]
  VALID --> DET[Deterministic fallback analyzer]
  VALID --> GEM[Gemini integration]
  API --> EL[ElevenLabs voice services]
  CTX --> SB[Supabase client]
  SB --> DB[(Supabase Auth + PostgreSQL)]
  DB --> RLS[Row Level Security policies]
```

## 2. Frontend responsibilities

- `src/App.tsx` and `src/pages/` provide the application routes and page-level experiences.
- `src/components/` contains reusable interface components, including dashboard and voice/mentor UI.
- `src/context/AuthContext.tsx` manages the current user session and authentication actions.
- `src/context/CareerDataContext.tsx` manages career workspace state, theme, demo seed data, and local persistence.
- `src/lib/api.ts` centralizes browser requests to the backend API.
- `src/types/career.ts` contains shared domain types.

Career workspace state is stored in browser localStorage under a user-scoped key. The current implementation also writes selected records, such as resume analyses, to Supabase when a configured non-demo account is active. Do not assume every workspace feature is backed by database persistence.

## 3. Backend and API

- `api/[...path].ts` exports the Express application for the Vercel API runtime.
- `server/app.ts` defines API routes, validates request bodies with Zod, applies a lightweight in-memory rate limiter, and coordinates AI and voice integrations.
- `server/index.ts` starts the Express server for local/self-hosted execution and serves the frontend build.
- `server/fallbackAnalyzer.ts` contains deterministic heuristic implementations for resume analysis, job matching, skill-gap analysis, interview generation, and feedback.
- `server/gemini.ts` wraps the Google Gemini SDK and structured JSON generation.
- `server/elevenlabs.ts` wraps voice listing, text-to-speech, speech-to-text, and signed conversational-agent session creation.

The API validates input before processing. The in-memory rate limiter is process-local and is not a distributed rate-limiting solution for horizontally scaled production deployments.

## 4. AI and demo behavior

Gemini-powered features use the server-side `GEMINI_API_KEY` and optional `GEMINI_MODEL`. If Gemini is not configured, selected analysis routes return deterministic heuristic results. If a Gemini request fails, the resume analysis route also falls back to its deterministic result.

Voice features use server-side ElevenLabs credentials:
- `ELEVENLABS_API_KEY` for voice listing, TTS and STT.
- `ELEVENLABS_AGENT_ID` for conversational-agent sessions.

The browser-facing health/status endpoints expose configuration status and the selected model label, not secret values. AI-generated career suggestions should be treated as assistive feedback, not guarantees of hiring outcomes or ATS behavior.

## 5. Authentication and persistence

Supabase is enabled when both `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are configured. Google OAuth additionally requires `VITE_ENABLE_GOOGLE_AUTH=true` and matching Supabase provider configuration.

Without Supabase configuration, the current frontend offers local/demo authentication and browser-local state. This mode is suitable for demonstrations only: it is not production-grade identity management, and local browser storage should not be treated as secure credential storage.

The SQL migrations in `supabase/migrations/` define profiles, resume-related records, job matches, skill profiles, roadmaps, interview sessions, applications, notifications, mentor conversations, and row-level security policies. Apply and review migrations in the target Supabase project before relying on hosted persistence. Publicly shared analysis records have a separate read policy; sharing should be enabled intentionally.

## 6. Environment configuration

Create a local `.env` file from `.env.example` and provide only the credentials required by the integrations you intend to test.

| Variable | Purpose |
|---|---|
| `GEMINI_API_KEY` | Server-side Gemini API access |
| `GEMINI_MODEL` | Optional Gemini model override |
| `ELEVENLABS_API_KEY` | Server-side ElevenLabs voice API access |
| `ELEVENLABS_AGENT_ID` | Optional ElevenLabs conversational agent |
| `VITE_SUPABASE_URL` | Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Supabase public/anon client key |
| `VITE_ENABLE_GOOGLE_AUTH` | Enables the Google sign-in UI when set to `true` |

Never commit real API keys, service-role keys, access tokens, or private credentials. Frontend-prefixed Vite variables are bundled for browser use; only public client credentials belong there. Keep provider secrets on the server.

## 7. Local development

Install dependencies with the package manager and lockfile used by the repository, then run:

```bash
npm install
npm run dev
```

For the production build and local API server:

```bash
npm run build
npm start
```

The package scripts also expose `npm run typecheck`. Confirm the exact deployment/runtime requirements in `vercel.json` before changing hosting configuration.

## 8. Known scope and limitations

- This is an academic demonstration project, not a commercial recruitment or hiring service.
- Heuristic fallback results are rule-based estimates, not validated ATS predictions.
- AI output quality and availability depend on external provider configuration, quotas, and network availability.
- Local/demo authentication and localStorage persistence are not substitutes for production identity and data protection.
- The in-memory API rate limiter does not coordinate limits across serverless instances.
- Supabase-backed persistence is conditional; verify each feature's write/read path before describing it as fully cloud-synced.
- Resume content can contain personal information. Use test data when demonstrating the project and avoid uploading sensitive documents unless you understand the configured storage and retention behavior.

## 9. Useful source locations

- API route definitions and validation: `server/app.ts`
- Deterministic fallback algorithms: `server/fallbackAnalyzer.ts`
- Gemini wrapper: `server/gemini.ts`
- Voice integrations: `server/elevenlabs.ts`
- Browser API client: `src/lib/api.ts`
- Supabase client configuration: `src/lib/supabase.ts`
- Authentication state: `src/context/AuthContext.tsx`
- Workspace state and persistence: `src/context/CareerDataContext.tsx`
- Database schema and access policies: `supabase/migrations/`
