# CareerLens AI — Academic Class Project

> A college coursework project exploring an AI-assisted career companion. This repository is a student project, not a commercial career service.


CareerLens AI is a full-stack SaaS web application for resume diagnostics, job description matching, skill gap mapping, truthful resume building, interview preparation, career roadmaps, and job application tracking.

## Key Features

- **Premium SaaS UI & Motion**: Dark navy (`#080B16`) glassmorphic interface with light/dark theme toggle, Framer Motion transitions, custom fine-pointer cursor with trailing ring, magnetic CTA buttons, subtle card tilt, and `prefers-reduced-motion` support.
- **AI Resume Analyzer**: Drag-and-drop PDF, DOCX, and TXT uploads (up to 5 MB) with real client-side text extraction (`pdfjs-dist` & `mammoth`), explainable ATS scoring, 7-dimension quality audit, skill gap chart, truthful bullet point upgrades, PDF export (`jspdf`), version history, and privacy-controlled share links (`/share/:slug`).
- **Job Matcher**: Paste any job description to inspect keyword overlap, missing terms, compatibility chart, and clear estimate disclaimers.
- **Skill Gap Analyzer**: Interactive Recharts radar chart comparing current vs. target role readiness across Technical and Soft skills with interactive proficiency updates.
- **AI Resume Builder**: 4 templates (`Minimal`, `Modern`, `Corporate`, `Student / Fresher`), live preview, truthful AI summary & bullet refinement, saved versions, and PDF export.
- **AI Interview Preparation**: Generates Technical, Behavioral, Situational, and HR questions with STAR frameworks and constructive feedback on typed practice answers.
- **Career Roadmap**: 6 guided tracks (*Software Developer, Data Analyst, AI/ML Engineer, Web Developer, UI/UX Designer, Cybersecurity Analyst*) with weekly milestones and completion tracking.
- **Application Tracker & Analytics**: 6-column Kanban board (*Wishlist, Applied, Assessment, Interview, Offer, Rejected*) with drag-and-drop plus Recharts analytics across ATS history, match trends, and pipeline status.
- **CareerLens AI Mentor (Text & ElevenLabs Voice Mode)**: Floating career mentor accessible on any page (`CareerMentorChat`) featuring permission-gated resume/roadmap context, markdown & code blocks, conversation history, prompt chips, and a full-screen `VoiceAssistant` with a 5-state reactive orb, live audio waveform, ElevenLabs TTS/STT/Conversational AI support, voice settings, and continuous transcripts.

## Tech Stack

- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, Framer Motion, Recharts, Lucide React
- **Document Processing & PDF**: `pdfjs-dist`, `mammoth`, `jspdf`
- **Backend API**: Express (`server/app.ts` mounted via Vite dev middleware & production server `server/index.ts`), Zod validation, per-IP rate limiting, `@google/genai` (Gemini API)
- **Database & Auth**: Supabase (`@supabase/supabase-js`) with full PostgreSQL schema & Row Level Security in `supabase/migrations/001_initial_schema.sql`, plus automatic clearly labeled Demo Mode when credentials are not configured.

## Getting Started

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure environment variables**:
   Copy `.env.example` to `.env` and optionally add your keys:
   ```bash
   cp .env.example .env
   ```
   - `GEMINI_API_KEY`: Enables live Gemini AI analysis on the server (never exposed to the client). When omitted, CareerLens AI runs deterministic local analysis labeled as **Demo Mode**.
   - `VITE_SUPABASE_URL` & `VITE_SUPABASE_ANON_KEY`: Enables Supabase Auth & PostgreSQL persistence. Apply `supabase/migrations/001_initial_schema.sql` in your Supabase SQL Editor.

3. **Run in development**:
   ```bash
   npm run dev
   ```
   Starts Vite with the integrated `/api/*` Express backend at `http://localhost:5173`.

4. **Build and run in production**:
   ```bash
   npm run build
   npm start
   ```

## Deploying on Vercel

The Vite frontend is deployed as static files and the Express API is deployed
as the `api/[...path].ts` Vercel Function. This is important: deploying only
the `dist` folder would leave the chatbot and voice endpoints unavailable.

1. Import the GitHub repository into Vercel with the repository root as the
   **Root Directory**. Vercel will use `npm run build` and publish `dist`.
2. In **Project Settings → Environment Variables**, add these values for
   Production (and Preview if previews should use live AI):
   - `GEMINI_API_KEY` — required for live chatbot and AI analysis.
   - `GEMINI_MODEL` — optional; defaults to `gemini-2.5-flash`.
   - `ELEVENLABS_API_KEY` — required for ElevenLabs voice listing, TTS, and STT.
   - `ELEVENLABS_AGENT_ID` — optional; only needed for an ElevenLabs
     Conversational AI signed session.
   - `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, and optionally
     `VITE_ENABLE_GOOGLE_AUTH` — only for Supabase features. These are public
     browser configuration values, not service-role credentials.
3. Do **not** add `SUPABASE_SERVICE_ROLE_KEY` unless a future server-only
   feature actually needs it. Never use `VITE_` for Gemini or ElevenLabs keys.
4. Redeploy after changing any variable. Open `/api/health` on the deployment
   to confirm that `aiConfigured` and `elevenLabsConfigured` are true (the
   response does not expose keys).

Without AI or ElevenLabs variables the application remains usable in its
clearly labelled deterministic/demo mode.


## Academic context

CareerLens AI was developed as a college class project to explore full-stack application development and AI-assisted career workflows. The live AI, voice, authentication, and persistence capabilities depend on the optional services and environment variables described above; when credentials are absent, the application uses its clearly labelled demo behavior. This project should be evaluated as a student learning and demonstration project.


## Technical documentation

- [Architecture, data flow, integrations, environment variables, and known limitations](docs/ARCHITECTURE.md)
