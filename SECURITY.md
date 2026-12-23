# Security Review

> Scope: static review of the repository source and Supabase migration files. This is a student-project review, not a penetration test, production security certification, or proof that the deployed environment is configured securely.

## Executive summary

The repository contains useful safeguards: Zod request validation, request-body and upload size limits, server-side provider credentials, Supabase Row Level Security (RLS) policies on the documented tables, and a private resume-storage bucket with user-folder policies.

The local plaintext-password fallback identified in the earlier review has now been removed. Password-based account creation and sign-in require Supabase Auth; the local demo mode remains available and stores only its fixed sample profile. The remaining findings below still need attention before describing this application as production-ready.

## Findings

### Resolved — local fallback stored passwords in browser localStorage

**Location:** `src/context/AuthContext.tsx`.

The former local account fallback stored passwords directly in browser localStorage. The fallback has been removed:
- Email/password sign-in and account creation now fail closed with a clear message when Supabase Auth is not configured.
- The legacy `careerlens_local_users_v1` store is removed during auth initialization.
- The app retains the fixed, clearly labelled Demo Mode profile; it does not store a user password.
- Only that fixed demo profile is accepted when restoring a local session.

**Important migration note:** Existing locally registered accounts from the old fallback are not migrated. Their saved local password records are deleted by the updated app on initialization. Users who need real accounts must use a configured Supabase Auth deployment.

### High priority — public shared analysis policy exposes complete rows

**Location:** `supabase/migrations/001_initial_schema.sql`, `resume_analyses` table policy named `Public shared analyses are readable`.

The policy permits anonymous reads of every column for rows where `is_public = true`. The row includes `result_payload`, `job_description`, `file_name`, and other analysis data. If the result payload contains resume excerpts or personal details, marking a report public can expose more than the user expects.

**Recommended remediation:**
- Review the public-sharing feature and make the disclosure explicit to the user.
- Prefer a dedicated public view or RPC that returns only intentionally shareable fields, rather than granting anonymous access to the complete table row.
- Test both anonymous and authenticated access with a non-owner account before deployment.
- Do not rely on an unguessable `share_slug` as the sole privacy control.

### Medium priority — API analysis and voice endpoints are not user-authenticated

**Location:** `server/app.ts`.

The API applies a process-local IP rate limiter, but the reviewed route handlers do not establish a Supabase user identity before accepting analysis/chat/voice requests. Public endpoints may therefore be callable outside the UI and can consume provider quota or process user-submitted resume content.

**Recommended remediation:**
- Decide which endpoints are intentionally public for the class demo.
- For user-specific or costly operations, verify Supabase access tokens server-side and enforce per-user authorization.
- Add a distributed rate limiter or provider-side usage limits; the in-memory map is per process and does not coordinate across serverless instances.
- Add request timeouts and provider-specific cost/size controls.

### Resolved — local demo session validation and profile-write handling

**Location:** `src/context/AuthContext.tsx`.

Local session restoration now accepts only the fixed demo profile shape and removes invalid or non-demo local session data. Authenticated profile updates now check and propagate Supabase write errors before updating local state. These changes reduce the risk of treating editable browser storage as a trusted identity or showing an unsaved database update as successful.

### Low priority — unnecessary service-role placeholders in the environment template

**Location:** `.env.example`.

The template includes `SUPABASE_SERVICE_ROLE_KEY`, while the documented current client integration uses the public anon key. A service-role key bypasses RLS and must never be exposed to Vite or committed with a real value.

**Recommended remediation:**
- Remove the unused placeholder until a server-only feature requires it.
- If introduced later, keep it server-only and document that it must never use a `VITE_` prefix.

## Existing positive controls observed

- API JSON bodies are limited to 2 MB.
- Uploaded audio is limited to 10 MB in the reviewed Multer configuration.
- Request payloads use Zod schemas with field length and enum constraints.
- Gemini and ElevenLabs credentials are read by server-side modules rather than frontend-prefixed environment variables.
- The resume storage bucket is configured as private and has user-folder policies for insert, select, and delete.
- Core Supabase tables have RLS enabled and owner-scoped policies in the initial migration.
- The repository ignores `.env` and `.env.*` files while allowing `.env.example`.

## Verification checklist before production claims

- [x] Remove local plaintext-password authentication; require Supabase Auth for real accounts.
- [ ] Narrow public analysis access to a safe, explicit set of fields.
- [ ] Verify bearer-token authentication and authorization for protected API routes.
- [ ] Replace the process-local limiter for scaled deployments.
- [x] Validate local demo session data and handle profile-write failures.
- [ ] Remove unused service-role placeholders from public templates.
- [ ] Test RLS with anonymous, owner, and non-owner accounts.
- [ ] Review provider retention and privacy terms before processing real resumes.
- [ ] Run dependency audit, typecheck, tests, and production build in CI.

## Scope note

This document records findings from source inspection. No live Supabase project, provider dashboard, secret values, production database policies, or deployed runtime configuration were accessed or changed. The code change was committed, but no local build/test runner or configured GitHub Actions workflow was available in this repository during this pass; automated typecheck/build/test verification remains outstanding. Recheck findings against the actual deployed configuration.
