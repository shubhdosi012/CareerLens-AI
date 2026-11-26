import express, { type Request, type Response, type NextFunction } from "express";
import multer from "multer";
import { z } from "zod";
import {
  analyzeResumeDeterministic,
  analyzeSkillGapDeterministic,
  evaluateAnswerDeterministic,
  generateInterviewDeterministic,
  improveResumeDeterministic,
  matchJobDeterministic,
} from "./fallbackAnalyzer.ts";
import {
  fetchElevenLabsVoices,
  getElevenLabsSignedConversationUrl,
  isElevenLabsAgentConfigured,
  isElevenLabsConfigured,
  synthesizeElevenLabsSpeech,
  transcribeWithElevenLabs,
} from "./elevenlabs.ts";
import { generateChatReply, generateStructuredJson, getGeminiModel, isGeminiConfigured } from "./gemini.ts";
import { buildMentorSystemPrompt, generateMentorDemoReply } from "./mentorPrompt.ts";
import type {
  InterviewQuestion,
  JobMatchResult,
  ResumeAnalysisResult,
  SkillGapResult,
} from "../src/types/career";

// Simple in-memory rate limiter for API endpoints
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function apiRateLimit(req: Request, res: Response, next: NextFunction) {
  const ip = req.ip || req.socket.remoteAddress || "unknown";
  const now = Date.now();
  const windowMs = 60_000;
  const maxRequests = 50;

  const current = rateBuckets.get(ip);
  if (!current || now > current.resetAt) {
    rateBuckets.set(ip, { count: 1, resetAt: now + windowMs });
    return next();
  }

  if (current.count >= maxRequests) {
    return res.status(429).json({
      error: "Rate limit exceeded. Please wait a minute before running another analysis.",
    });
  }

  current.count += 1;
  return next();
}

const analyzeResumeSchema = z.object({
  resumeText: z.string().min(40, "Please provide at least 40 characters of resume text.").max(40000),
  fileName: z.string().min(1).max(200).default("resume.pdf"),
  targetRole: z.string().min(2, "Target job title is required.").max(120),
  targetIndustry: z.string().min(2).max(120).default("Technology"),
  experienceLevel: z.string().min(2).max(80).default("Mid-Level (3-5 yrs)"),
  jobDescription: z.string().max(20000).optional().default(""),
});

const jobMatchSchema = z.object({
  resumeText: z.string().min(40, "Resume text must be at least 40 characters.").max(40000),
  companyName: z.string().min(1, "Company name is required.").max(120),
  roleTitle: z.string().min(2, "Role title is required.").max(120),
  jobDescription: z.string().min(40, "Please paste the job description (at least 40 characters).").max(25000),
});

const skillGapSchema = z.object({
  resumeText: z.string().min(10, "Please provide at least a few skills or resume text.").max(40000),
  targetRole: z.string().min(2).max(120),
  experienceLevel: z.string().min(2).max(80).default("Mid-Level (3-5 yrs)"),
});

const improveResumeSchema = z.object({
  type: z.enum(["summary", "bullet"]),
  content: z.string().min(8, "Please enter content to improve.").max(4000),
  targetRole: z.string().min(2).max(120),
  contextText: z.string().max(4000).optional().default(""),
});

const interviewGenSchema = z.object({
  resumeText: z.string().max(30000).optional().default(""),
  targetRole: z.string().min(2).max(120),
  jobDescription: z.string().max(15000).optional().default(""),
  experienceLevel: z.string().min(2).max(80).default("Mid-Level (3-5 yrs)"),
});

const interviewFeedbackSchema = z.object({
  question: z.string().min(5).max(1000),
  category: z.enum(["Technical", "HR", "Behavioral", "Situational"]),
  targetRole: z.string().min(2).max(120),
  userAnswer: z.string().min(12, "Please write at least 12 characters before requesting feedback.").max(8000),
});

const personalContextSchema = z
  .object({
    targetRole: z.string().max(150).optional(),
    experienceLevel: z.string().max(100).optional(),
    latestResumeFileName: z.string().max(200).optional(),
    latestResumeExcerpt: z.string().max(3000).optional(),
    latestAtsScore: z.number().min(0).max(100).optional(),
    scoreExplanation: z.string().max(1000).optional(),
    detectedSkills: z.array(z.string().max(80)).max(40).optional(),
    missingSkills: z.array(z.string().max(80)).max(40).optional(),
    activeRoadmapTitle: z.string().max(150).optional(),
    roadmapProgressPct: z.number().min(0).max(100).optional(),
    interviewPracticedCount: z.number().min(0).max(200).optional(),
  })
  .optional();

const chatSchema = z.object({
  message: z.string().min(1).max(2500),
  contextSummary: z.string().max(4000).optional().default(""),
  usePersonalContext: z.boolean().optional().default(false),
  personalContext: personalContextSchema,
  forVoice: z.boolean().optional().default(false),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().max(3000),
      })
    )
    .max(16)
    .optional()
    .default([]),
});

const ttsSchema = z.object({
  text: z.string().min(1, "Text is required.").max(2500, "Text exceeds 2500 characters."),
  voiceId: z.string().min(2).max(100),
  speed: z.number().min(0.7).max(1.2).optional().default(1.0),
});

const audioUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
});

function uid(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

export function createApiApp() {
  const app = express();
  app.use("/api", express.json({ limit: "2mb" }));
  app.use("/api", apiRateLimit);

  app.get("/api/health", (_req, res) => {
    res.json({
      status: "ok",
      aiConfigured: isGeminiConfigured(),
      elevenLabsConfigured: isElevenLabsConfigured(),
      elevenLabsAgentConfigured: isElevenLabsAgentConfigured(),
      model: isGeminiConfigured() ? getGeminiModel() : "demo-local-heuristic",
      timestamp: new Date().toISOString(),
    });
  });

  app.post("/api/analyze-resume", async (req, res) => {
    const parsed = analyzeResumeSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid input." });
    }

    const input = parsed.data;
    const fallback = analyzeResumeDeterministic(input);

    if (!isGeminiConfigured()) {
      return res.json(fallback);
    }

    try {
      const prompt = `You are CareerLens AI, an ethical, precise career & ATS resume analyst.
CRITICAL RULES:
- NEVER invent experience, companies, titles, certifications, qualifications, metrics, or skills that are NOT in the user's resume text.
- If a bullet point lacks numbers, rewrite it using action verbs and bracketed placeholders like [X%] or [N users] so the user fills in only real facts.
- Return ONLY valid JSON matching the schema below.

Target Role: ${input.targetRole}
Target Industry: ${input.targetIndustry}
Experience Level: ${input.experienceLevel}
Job Description: ${input.jobDescription || "(none provided)"}
Resume Text:
"""
${input.resumeText.slice(0, 14000)}
"""

Return JSON with exact keys:
{
  "atsScore": number (0-100),
  "scoreExplanation": string,
  "categoryScores": [{ "category": string, "score": number, "maxScore": number, "summary": string }] (4 categories summing to 100 maxScore),
  "qualityFeedback": [{ "section": "Formatting"|"Content Quality"|"Professional Summary"|"Skills Section"|"Experience Section"|"Education Section"|"Keyword Relevance", "status": "Strong"|"Needs Polish"|"Attention", "score": number (0-100), "feedback": string }] (all 7 sections),
  "detectedSkills": string[],
  "matchingSkills": string[],
  "missingSkills": string[],
  "recommendedSkills": string[],
  "skillCategories": [{ "category": string, "detectedCount": number, "targetCount": number }],
  "bulletImprovements": [{ "original": string, "improved": string, "rationale": string }] (up to 4 bullets taken verbatim from resumeText),
  "improvedSummary": string,
  "actionableRecommendations": string[],
  "keywordSuggestions": string[]
}`;

      const aiData = await generateStructuredJson<Partial<ResumeAnalysisResult>>(prompt);
      const result: ResumeAnalysisResult = {
        ...fallback,
        ...aiData,
        id: uid("ana"),
        createdAt: new Date().toISOString(),
        fileName: input.fileName,
        targetRole: input.targetRole,
        targetIndustry: input.targetIndustry,
        experienceLevel: input.experienceLevel,
        jobDescription: input.jobDescription,
        resumeExcerpt: input.resumeText.slice(0, 420),
        mode: "ai",
        modeLabel: `Live Gemini AI (${getGeminiModel()})`,
        isPublic: false,
        shareSlug: uid("share"),
      };
      return res.json(result);
    } catch (err) {
      console.error("Gemini analyze-resume error:", err);
      return res.json({
        ...fallback,
        modeLabel: "Demo Fallback (Gemini API unavailable or rate-limited — showing deterministic analysis)",
      });
    }
  });

  app.post("/api/job-match", async (req, res) => {
    const parsed = jobMatchSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid job match input." });
    }

    const input = parsed.data;
    const fallback = matchJobDeterministic(input);

    if (!isGeminiConfigured()) {
      return res.json(fallback);
    }

    try {
      const prompt = `Compare this resume strictly and honestly against the job description. Never fabricate experience.
Company: ${input.companyName}
Role: ${input.roleTitle}
Job Description:
"""
${input.jobDescription.slice(0, 10000)}
"""
Resume:
"""
${input.resumeText.slice(0, 12000)}
"""
Return valid JSON:
{
  "matchPercentage": number (0-100),
  "matchedKeywords": string[],
  "missingKeywords": string[],
  "relevantExperienceHighlights": string[],
  "skillsCompatibilitySummary": string,
  "recommendations": string[],
  "comparisonChart": [{ "dimension": string, "candidateScore": number, "roleBenchmark": number }]
}`;
      const aiData = await generateStructuredJson<Partial<JobMatchResult>>(prompt);
      return res.json({
        ...fallback,
        ...aiData,
        id: uid("match"),
        createdAt: new Date().toISOString(),
        companyName: input.companyName,
        roleTitle: input.roleTitle,
        jobDescription: input.jobDescription,
        mode: "ai",
        modeLabel: `Live Gemini AI (${getGeminiModel()})`,
        disclaimer:
          "Estimated compatibility score generated by AI for guidance only. Actual employer ATS filters and recruiter evaluations vary.",
      });
    } catch (err) {
      console.error("Gemini job-match error:", err);
      return res.json({
        ...fallback,
        modeLabel: "Demo Fallback (Gemini API unavailable — showing local comparison)",
      });
    }
  });

  app.post("/api/skill-gap", async (req, res) => {
    const parsed = skillGapSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid skill gap request." });
    }

    const input = parsed.data;
    const fallback = analyzeSkillGapDeterministic(input);

    if (!isGeminiConfigured()) {
      return res.json(fallback);
    }

    try {
      const prompt = `Analyze skill gaps honestly between this resume and target role (${input.targetRole}, ${input.experienceLevel}).
Resume:
"""
${input.resumeText.slice(0, 12000)}
"""
Return JSON:
{
  "readinessScore": number (0-100),
  "skills": [{ "id": string, "name": string, "category": "Technical"|"Soft", "status": "Current"|"Missing", "level": "Beginner"|"Intermediate"|"Advanced", "targetLevel": "Beginner"|"Intermediate"|"Advanced", "progress": number (0-100), "learningTopic": string }],
  "radarData": [{ "subject": string, "current": number, "target": number }] (5-6 axes),
  "learningSuggestions": string[]
}`;
      const aiData = await generateStructuredJson<Partial<SkillGapResult>>(prompt);
      return res.json({
        ...fallback,
        ...aiData,
        targetRole: input.targetRole,
        mode: "ai",
        modeLabel: `Live Gemini AI (${getGeminiModel()})`,
      });
    } catch (err) {
      console.error("Gemini skill-gap error:", err);
      return res.json(fallback);
    }
  });

  app.post("/api/improve-resume", async (req, res) => {
    const parsed = improveResumeSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid improvement request." });
    }

    const input = parsed.data;
    const fallback = improveResumeDeterministic(input);

    if (!isGeminiConfigured()) {
      return res.json(fallback);
    }

    try {
      const prompt = `Rewrite this resume ${input.type} for a ${input.targetRole} role.
STRICT TRUTHFULNESS RULE: Do NOT invent any new metrics, technologies, companies, or achievements not present in the original text. If quantifiable impact would help and isn't given, use bracketed placeholders like [X%] or [N users].
Original ${input.type}:
"""
${input.content}
"""
Return JSON: { "improved": string, "rationale": string }`;
      const aiData = await generateStructuredJson<{ improved: string; rationale: string }>(prompt);
      return res.json({
        improved: aiData.improved || fallback.improved,
        rationale: aiData.rationale || fallback.rationale,
        modeLabel: `Live Gemini AI (${getGeminiModel()})`,
      });
    } catch (err) {
      console.error("Gemini improve-resume error:", err);
      return res.json(fallback);
    }
  });

  app.post("/api/interview-generate", async (req, res) => {
    const parsed = interviewGenSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid interview request." });
    }

    const input = parsed.data;
    const fallback = generateInterviewDeterministic(input);

    if (!isGeminiConfigured()) {
      return res.json(fallback);
    }

    try {
      const prompt = `Generate 6 realistic interview questions tailored to:
Target Role: ${input.targetRole}
Experience Level: ${input.experienceLevel}
Job Description: ${input.jobDescription || "(not provided)"}
Resume Context: ${input.resumeText.slice(0, 6000) || "(not provided)"}

Include a mix of Technical, HR, Behavioral, and Situational categories.
Return JSON:
{
  "questions": [
    {
      "id": string,
      "category": "Technical"|"HR"|"Behavioral"|"Situational",
      "question": string,
      "whyAsked": string,
      "answerFramework": string[]
    }
  ]
}`;
      const aiData = await generateStructuredJson<{ questions: Omit<InterviewQuestion, "userAnswer">[] }>(prompt);
      const questions: InterviewQuestion[] = (aiData.questions || []).map((q, idx) => ({
        ...q,
        id: q.id || uid(`q${idx}`),
        userAnswer: "",
      }));
      return res.json({
        mode: "ai" as const,
        modeLabel: `Live Gemini AI (${getGeminiModel()})`,
        questions: questions.length > 0 ? questions : fallback.questions,
      });
    } catch (err) {
      console.error("Gemini interview-generate error:", err);
      return res.json(fallback);
    }
  });

  app.post("/api/interview-feedback", async (req, res) => {
    const parsed = interviewFeedbackSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid answer submission." });
    }

    const input = parsed.data;
    const fallback = evaluateAnswerDeterministic(input);

    if (!isGeminiConfigured()) {
      return res.json(fallback);
    }

    try {
      const prompt = `Evaluate this candidate's practice interview answer constructively. Do not claim this guarantees interview success.
Role: ${input.targetRole}
Category: ${input.category}
Question: ${input.question}
Candidate Answer:
"""
${input.userAnswer}
"""
Return JSON:
{
  "clarityScore": number (0-100),
  "strengths": string[],
  "improvements": string[],
  "suggestedOutline": string
}`;
      const aiData = await generateStructuredJson<{
        clarityScore: number;
        strengths: string[];
        improvements: string[];
        suggestedOutline: string;
      }>(prompt);
      return res.json({
        ...fallback,
        ...aiData,
        modeLabel: `Live Gemini AI (${getGeminiModel()})`,
      });
    } catch (err) {
      console.error("Gemini interview-feedback error:", err);
      return res.json(fallback);
    }
  });

  app.post("/api/career-chat", async (req, res) => {
    const parsed = chatSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "Please enter a valid message." });
    }

    const { message, usePersonalContext, personalContext, history, forVoice } = parsed.data;
    const safePersonalContext = usePersonalContext ? personalContext : undefined;

    if (!isGeminiConfigured()) {
      const reply = generateMentorDemoReply({
        userMessage: message,
        usePersonalContext,
        personalContext: safePersonalContext,
      });
      return res.json({
        reply,
        mode: "demo",
        modeLabel: "Demo Mode — CareerLens AI Mentor (Add GEMINI_API_KEY for live Gemini AI)",
      });
    }

    try {
      const prompt = buildMentorSystemPrompt({
        userMessage: message,
        usePersonalContext,
        personalContext: safePersonalContext,
        history,
        forVoice,
      });

      const reply = await generateChatReply(prompt);
      return res.json({
        reply,
        mode: "ai",
        modeLabel: `Live Gemini AI (${getGeminiModel()})`,
      });
    } catch (err) {
      console.error("Gemini chat error:", err);
      const fallbackReply = generateMentorDemoReply({
        userMessage: message,
        usePersonalContext,
        personalContext: safePersonalContext,
      });
      return res.json({
        reply: fallbackReply,
        mode: "demo",
        modeLabel: "Demo Fallback (Gemini temporarily unavailable)",
      });
    }
  });

  // ---------------------------------------------------------------------------
  // ElevenLabs Voice Integration Routes (API key strictly server-side)
  // ---------------------------------------------------------------------------
  app.get("/api/voice/status", (_req, res) => {
    res.json({
      geminiConfigured: isGeminiConfigured(),
      elevenLabsConfigured: isElevenLabsConfigured(),
      elevenLabsAgentConfigured: isElevenLabsAgentConfigured(),
      modeLabel: isElevenLabsConfigured()
        ? "ElevenLabs Voice Connected"
        : "Demo Mode — Configure ELEVENLABS_API_KEY for realistic ElevenLabs voice",
    });
  });

  app.get("/api/voice/voices", async (_req, res) => {
    if (!isElevenLabsConfigured()) {
      return res.json({
        configured: false,
        voices: [],
        message: "ELEVENLABS_API_KEY is not configured. Using Demo Mode.",
      });
    }

    try {
      const voices = await fetchElevenLabsVoices();
      return res.json({
        configured: true,
        voices,
      });
    } catch (err) {
      console.error("ElevenLabs voices fetch error:", err);
      return res.status(502).json({
        configured: true,
        voices: [],
        error: err instanceof Error ? err.message : "Failed to fetch ElevenLabs voices.",
      });
    }
  });

  app.post("/api/voice/tts", async (req, res) => {
    const parsed = ttsSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid TTS payload." });
    }

    if (!isElevenLabsConfigured()) {
      return res.status(503).json({
        demoMode: true,
        error: "ELEVENLABS_API_KEY is not configured on the server.",
      });
    }

    try {
      const audio = await synthesizeElevenLabsSpeech(parsed.data);
      res.setHeader("Content-Type", "audio/mpeg");
      res.setHeader("Cache-Control", "no-store");
      return res.send(audio);
    } catch (err) {
      console.error("ElevenLabs TTS error:", err);
      return res.status(502).json({
        error: err instanceof Error ? err.message : "ElevenLabs TTS request failed.",
      });
    }
  });

  app.post("/api/voice/stt", audioUpload.single("audio"), async (req, res) => {
    if (!req.file) {
      return res.status(400).json({ error: "No audio file provided." });
    }
    if (!isElevenLabsConfigured()) {
      return res.status(503).json({
        demoMode: true,
        error: "ELEVENLABS_API_KEY is not configured for server-side transcription.",
      });
    }

    try {
      const text = await transcribeWithElevenLabs({
        audioBuffer: req.file.buffer,
        mimeType: req.file.mimetype,
        fileName: req.file.originalname,
      });
      return res.json({ text });
    } catch (err) {
      console.error("ElevenLabs STT error:", err);
      return res.status(502).json({
        error: err instanceof Error ? err.message : "Speech-to-text failed.",
      });
    }
  });

  app.post("/api/voice/session", async (_req, res) => {
    if (!isElevenLabsAgentConfigured()) {
      return res.status(503).json({
        configured: false,
        error:
          "ELEVENLABS_AGENT_ID and ELEVENLABS_API_KEY are required for ElevenLabs Conversational AI sessions.",
      });
    }

    try {
      const signedUrl = await getElevenLabsSignedConversationUrl();
      return res.json({
        configured: true,
        signedUrl,
      });
    } catch (err) {
      console.error("ElevenLabs session error:", err);
      return res.status(502).json({
        configured: true,
        error: err instanceof Error ? err.message : "Could not initialize ElevenLabs voice session.",
      });
    }
  });

  app.use("/api", (_req, res) => {
    res.status(404).json({ error: "API endpoint not found." });
  });

  return app;
}
