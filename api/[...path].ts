// Vercel Node.js serverless entry point.
//
// The frontend calls same-origin `/api/*` endpoints.  Vite's production build
// only contains static files, so the Express app must also be exposed as a
// Vercel Function; `server/index.ts` is only for a long-running Node server.
import { createApiApp } from "../server/app";

export default createApiApp();
