import type {
  ElevenLabsVoiceOption,
  InterviewCategory,
  InterviewQuestion,
  JobMatchResult,
  MentorPersonalContextPayload,
  ResumeAnalysisResult,
  SkillGapResult,
  VoiceStatusResponse,
} from "@/types/career";

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || `Request failed (${res.status})`);
  }
  return data as T;
}

export async function fetchApiHealth(): Promise<{
  status: string;
  aiConfigured: boolean;
  model: string;
}> {
  const res = await fetch("/api/health");
  if (!res.ok) {
    return { status: "offline", aiConfigured: false, model: "demo-local-heuristic" };
  }
  return res.json();
}

export function analyzeResumeApi(payload: {
  resumeText: string;
  fileName: string;
  targetRole: string;
  targetIndustry: string;
  experienceLevel: string;
  jobDescription?: string;
}): Promise<ResumeAnalysisResult> {
  return postJson<ResumeAnalysisResult>("/api/analyze-resume", payload);
}

export function matchJobApi(payload: {
  resumeText: string;
  companyName: string;
  roleTitle: string;
  jobDescription: string;
}): Promise<JobMatchResult> {
  return postJson<JobMatchResult>("/api/job-match", payload);
}

export function analyzeSkillGapApi(payload: {
  resumeText: string;
  targetRole: string;
  experienceLevel: string;
}): Promise<SkillGapResult> {
  return postJson<SkillGapResult>("/api/skill-gap", payload);
}

export function improveResumeTextApi(payload: {
  type: "summary" | "bullet";
  content: string;
  targetRole: string;
  contextText?: string;
}): Promise<{ improved: string; rationale: string; modeLabel: string }> {
  return postJson("/api/improve-resume", payload);
}

export function generateInterviewApi(payload: {
  resumeText?: string;
  targetRole: string;
  jobDescription?: string;
  experienceLevel: string;
}): Promise<{ mode: "ai" | "demo"; modeLabel: string; questions: InterviewQuestion[] }> {
  return postJson("/api/interview-generate", payload);
}

export function evaluateInterviewAnswerApi(payload: {
  question: string;
  category: InterviewCategory;
  targetRole: string;
  userAnswer: string;
}): Promise<{
  clarityScore: number;
  strengths: string[];
  improvements: string[];
  suggestedOutline: string;
  modeLabel: string;
}> {
  return postJson("/api/interview-feedback", payload);
}

export function sendCareerChatApi(payload: {
  message: string;
  contextSummary?: string;
  usePersonalContext?: boolean;
  personalContext?: MentorPersonalContextPayload;
  forVoice?: boolean;
  history: { role: "user" | "assistant"; content: string }[];
}): Promise<{ reply: string; mode?: "ai" | "demo"; modeLabel: string }> {
  return postJson("/api/career-chat", payload);
}

export async function fetchVoiceStatusApi(): Promise<VoiceStatusResponse> {
  const res = await fetch("/api/voice/status");
  if (!res.ok) {
    return {
      geminiConfigured: false,
      elevenLabsConfigured: false,
      elevenLabsAgentConfigured: false,
      modeLabel: "Demo Mode — Voice backend offline",
    };
  }
  return res.json();
}

export async function fetchElevenLabsVoicesApi(): Promise<{
  configured: boolean;
  voices: ElevenLabsVoiceOption[];
  message?: string;
  error?: string;
}> {
  const res = await fetch("/api/voice/voices");
  const data = await res.json().catch(() => ({ configured: false, voices: [] }));
  return data;
}

export async function synthesizeVoiceTtsApi(payload: {
  text: string;
  voiceId: string;
  speed?: number;
}): Promise<{ audioBlob: Blob | null; demoMode: boolean; error?: string }> {
  const res = await fetch("/api/voice/tts", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (res.status === 503) {
    const err = await res.json().catch(() => ({}));
    return {
      audioBlob: null,
      demoMode: true,
      error: (err as { error?: string }).error || "ELEVENLABS_API_KEY not configured",
    };
  }

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error((err as { error?: string }).error || `TTS request failed (${res.status})`);
  }

  const audioBlob = await res.blob();
  return { audioBlob, demoMode: false };
}

export async function transcribeAudioApi(audioBlob: Blob): Promise<string> {
  const form = new FormData();
  form.append("audio", audioBlob, "voice-input.webm");
  const res = await fetch("/api/voice/stt", {
    method: "POST",
    body: form,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || "Transcription failed");
  }
  return (data as { text?: string }).text || "";
}

export async function createElevenLabsSessionApi(): Promise<{
  configured: boolean;
  signedUrl?: string;
  error?: string;
}> {
  const res = await fetch("/api/voice/session", { method: "POST" });
  const data = await res.json().catch(() => ({ configured: false }));
  return data;
}
