# Security Review

> Scope: static review of the repository source and Supabase migration files. This is a student-project review, not a penetration test, production security certification, or proof that the deployed environment is configured securely.

## Executive summary

The repository contains several useful safeguards: Zod request validation, request-body and upload size limits, server-side provider credentials, Supabase Row Level Security (RLS) policies on the documented tables, and a private resume-storage bucket with user-folder policies.

The following issues should be addressed before describing this application as production-ready.

## Findings

### High priority — local fallback stores passwords in browser localStorage

**Location:** `src/context/AuthContext.tsx` (`LOCAL_USERS_KEY`, local `signUp` and `signIn` fallback).

When Supabase is not configured, the local account fallback stores each password directly in a JSON object in browser localStorage. Any script executing in the origin, browser profile access, or a compromised dependency can read it. This is not secure authentication and must not be used for real accounts or real passwords.

**Recommended remediation:**
- Prefer requiring Supabase Auth for account creation and password sign-in.
- If offline demonstration access is needed, retain only the clearly labelled demo account and remove the local password-account flow.
- Do not attempt to make client-side password storage production-safe by adding a client-side hash; a hash stored beside the profile is still vulnerable to offline guessing and same-origin script access.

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

### Medium priority — local demo session data is trusted from localStorage

**Location:** `src/context/AuthContext.tsx`.

The local session is parsed and cast to `UserProfile` without runtime validation. Browser storage is user-editable and should not be treated as a trusted identity source.

**Recommended remediation:**
- Keep demo mode clearly separate from authenticated mode.
- Validate the stored shape before rendering it.
- Never use a local demo profile as authorization evidence for server-side data access.

### Medium priority — profile update errors are not surfaced

**Location:** `src/context/AuthContext.tsx`, `updateProfile`.

The Supabase `upsert` result is not checked for an error. The local UI state can be updated even when the database write fails, leaving the user with a misleading impression that the change was saved.

**Recommended remediation:**
- Check and propagate the Supabase error.
- Update local state only after a successful remote write for authenticated users, or clearly indicate pending/failed synchronization.
- Restrict accepted profile fields to an explicit allowlist.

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

- [ ] Remove local plaintext-password authentication or replace it with Supabase Auth.
- [ ] Narrow public analysis access to a safe, explicit set of fields.
- [ ] Verify bearer-token authentication and authorization for protected API routes.
- [ ] Replace the process-local limiter for scaled deployments.
- [ ] Validate local session data and handle profile-write failures.
- [ ] Remove unused service-role placeholders from public templates.
- [ ] Test RLS with anonymous, owner, and non-owner accounts.
- [ ] Review provider retention and privacy terms before processing real resumes.
- [ ] Run dependency audit, typecheck, tests, and production build in CI.

## Scope note

This document records findings from source inspection. No live Supabase project, provider dashboard, secret values, production database policies, or deployed runtime configuration were accessed or changed. Findings should be rechecked against the actual deployed configuration.
