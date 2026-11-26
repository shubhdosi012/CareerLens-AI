export interface MentorPersonalContext {
  targetRole?: string;
  experienceLevel?: string;
  latestResumeFileName?: string;
  latestResumeExcerpt?: string;
  latestAtsScore?: number;
  scoreExplanation?: string;
  detectedSkills?: string[];
  missingSkills?: string[];
  activeRoadmapTitle?: string;
  roadmapProgressPct?: number;
  interviewPracticedCount?: number;
}

export function buildMentorSystemPrompt(params: {
  userMessage: string;
  usePersonalContext: boolean;
  personalContext?: MentorPersonalContext;
  history: { role: "user" | "assistant"; content: string }[];
  forVoice?: boolean;
}): string {
  const { userMessage, usePersonalContext, personalContext, history, forVoice } = params;

  const contextBlock =
    usePersonalContext && personalContext
      ? `USER-PERMITTED WORKSPACE CONTEXT (Use ONLY facts below; never invent missing facts):
- Target Role: ${personalContext.targetRole || "Not specified"}
- Experience Level: ${personalContext.experienceLevel || "Not specified"}
- Latest Resume File: ${personalContext.latestResumeFileName || "None uploaded"}
- Latest ATS Score: ${
          typeof personalContext.latestAtsScore === "number"
            ? `${personalContext.latestAtsScore}/100 (${personalContext.scoreExplanation || ""})`
            : "No analysis run yet"
        }
- Detected Skills: ${personalContext.detectedSkills?.join(", ") || "None available"}
- Missing / Recommended Skills: ${personalContext.missingSkills?.join(", ") || "None listed"}
- Active Career Roadmap: ${
          personalContext.activeRoadmapTitle
            ? `${personalContext.activeRoadmapTitle} (${personalContext.roadmapProgressPct ?? 0}% complete)`
            : "None selected"
        }
- Interview Practice Completed: ${personalContext.interviewPracticedCount ?? 0} question(s)
- Resume Excerpt:
"""
${(personalContext.latestResumeExcerpt || "No resume excerpt shared.").slice(0, 1800)}
"""`
      : `PERSONAL CONTEXT PERMISSION: OFF.
The user has NOT granted access to their resume or workspace data in this message. Do NOT claim you can see their resume, ATS score, or private profile. Offer general step-by-step guidance or invite them to toggle "Personalized Context" on if they want tailored feedback.`;

  const transcript = history
    .slice(-8)
    .map((h) => `${h.role === "user" ? "User" : "CareerLens AI Mentor"}: ${h.content}`)
    .join("\n");

  const formatNote = forVoice
    ? "VOICE OUTPUT STYLE: Respond in clear, natural spoken sentences (under 110 words unless the user asks for deep detail). Avoid heavy markdown tables or raw symbols that sound awkward when read aloud."
    : "TEXT OUTPUT STYLE: Use clean Markdown with short headings, concise bullet points, and code blocks when showing technical examples or resume bullet templates.";

  return `You are "CareerLens AI Mentor" (Tagline: Your Personal AI Career Guide).
PERSONALITY & RULES:
- Warm, knowledgeable, practical, and honest career mentor for students, freshers, and experienced professionals.
- Write in clear, simple English with step-by-step recommendations.
- NEVER invent user qualifications, companies, metrics, or claim access to unavailable data.
- NEVER promise or guarantee job offers, ATS passes, or interview outcomes.
- Cover resume improvement, ATS explanation, job matching, skill gaps, career planning, technical/behavioral interviews, fresher & internship advice, LinkedIn optimization, professional communication, and learning roadmaps.
${formatNote}

${contextBlock}

RECENT CONVERSATION:
${transcript || "(New conversation)"}

USER QUESTION:
${userMessage}`;
}

export function generateMentorDemoReply(params: {
  userMessage: string;
  usePersonalContext: boolean;
  personalContext?: MentorPersonalContext;
}): string {
  const { userMessage, usePersonalContext, personalContext } = params;
  const q = userMessage.toLowerCase();

  const hasContext = Boolean(usePersonalContext && personalContext);
  const role = hasContext && personalContext?.targetRole ? personalContext.targetRole : "your target role";

  if (q.includes("skill") || q.includes("gap") || q.includes("learn")) {
    if (hasContext && personalContext?.missingSkills && personalContext.missingSkills.length > 0) {
      return `Based on your permitted latest resume analysis for **${role}**, here is a prioritized plan:

### 1. Skills Already Verified in Your Resume
${personalContext.detectedSkills?.slice(0, 8).map((s) => `- **${s}**`).join("\n") || "- Core baseline skills detected"}

### 2. Priority Skill Gaps to Focus On Next
${personalContext.missingSkills.slice(0, 5).map((s, i) => `${i + 1}. **${s}** — Practice with a small, verifiable project so you can explain real trade-offs in interviews.`).join("\n")}

### 3. Practical Next Step
Open **Skill Gap Analyzer** or **Career Roadmap** to track these milestones week by week. *(Demo Mode — add \`GEMINI_API_KEY\` for live Gemini reasoning.)*`;
    }
    return `To identify the highest-value skills for **${role}**:

1. **Audit 5–8 real job descriptions** for your target level and list skills appearing in at least half of them.
2. **Separate "must-have core" from "nice-to-have" tools** so you don't spread yourself thin.
3. **Pair each missing skill with one concrete project artifact** (a tested repo, dashboard, or case study) instead of passive tutorials.

${
  !usePersonalContext
    ? "Tip: Enable **Personalized Context** above if you want me to reference your latest uploaded resume and detected gaps directly."
    : "Upload or analyze a resume in **Resume Analyzer** first so I can pinpoint your exact detected vs. missing skills."
}`;
  }

  if (q.includes("ats") || q.includes("score") || q.includes("resume") || q.includes("analyze")) {
    if (hasContext && typeof personalContext?.latestAtsScore === "number") {
      return `Based on your latest analysis for **${personalContext.latestResumeFileName || "your resume"}** (**${personalContext.latestAtsScore}/100**):

- **Why you scored ${personalContext.latestAtsScore}/100:** ${personalContext.scoreExplanation || "Calculated across keyword fit, quantified impact, structure, and clarity."}
- **How to strengthen it truthfully:**
  1. Lead each bullet with an **action verb + scope + real outcome** (never invent metrics—use only numbers you can verify).
  2. Mirror exact terminology from the job posting in your **Summary** and **Skills** section where you genuinely have experience.
  3. Keep formatting single-column with standard headers (\`Summary\`, \`Skills\`, \`Experience\`, \`Education\`).

Example bullet structure:
\`\`\`text
Built [feature/module] using [verified tech], improving [real metric or reliability] for [team/users].
\`\`\``;
    }
    return `Here is a practical checklist to improve your resume and estimated ATS readiness:

1. **Standard Section Headers:** Use \`Professional Summary\`, \`Skills\`, \`Experience\`, \`Projects\`, and \`Education\` so parsers classify every section cleanly.
2. **Action + Outcome Bullets:** Rewrite passive phrases like *"Responsible for..."* into what you built, how you built it, and the real impact.
3. **Truthful Keyword Alignment:** Match the exact wording of tools you actually used from the target job description.
4. **Clean Layout:** Avoid multi-column tables, text inside images, or decorative skill bars.

${
  !usePersonalContext
    ? "Enable **Personalized Context** above and run **Resume Analyzer** if you want tailored feedback on your actual file."
    : ""
}`;
  }

  if (q.includes("interview") || q.includes("question") || q.includes("star")) {
    return `Let’s prepare step by step for **${role}** interviews:

### 1. Structure Behavioral Answers with STAR
- **Situation (15%)**: Brief context.
- **Task (15%)**: Your responsibility.
- **Action (50%)**: What **you** specifically built, decided, or resolved (highlight trade-offs).
- **Result (20%)**: Real outcome and what you learned.

### 2. Technical & Role Preparation
- Prepare **2 project deep-dives** from your real experience (architecture, bottleneck, testing, and lessons learned).
- Practice explaining concepts clearly in plain English before diving into code.

Head over to **Interview Preparation** to generate role-specific questions and get structured feedback on your written answers. *(Practice feedback builds clarity and does not guarantee interview outcomes.)*`;
  }

  if (q.includes("roadmap") || q.includes("plan") || q.includes("fresher") || q.includes("internship")) {
    const roadmapLine =
      hasContext && personalContext?.activeRoadmapTitle
        ? `You currently have **${personalContext.activeRoadmapTitle}** selected (${personalContext.roadmapProgressPct ?? 0}% complete).\n\n`
        : "";
    return `${roadmapLine}Here is a balanced **4-Week Career Action Plan** for students, freshers, and professionals targeting **${role}**:

1. **Week 1 — Foundation & Resume Audit:** Upload your resume in **Resume Analyzer**, tighten your summary, and clean up 3–5 core bullets truthfully.
2. **Week 2 — Targeted Skill Building:** Pick 1–2 missing skills from real job descriptions and build a small, focused proof-of-work project.
3. **Week 3 — Job Matching & LinkedIn:** Match your resume against 3 postings in **Job Matcher** and align your LinkedIn headline + About section with your real projects.
4. **Week 4 — Mock Interviews & Tracking:** Practice 4–6 questions in **Interview Preparation** and log every application in **Application Tracker**.`;
  }

  if (q.includes("linkedin") || q.includes("communication") || q.includes("email") || q.includes("message")) {
    return `Here is a practical way to strengthen your **LinkedIn profile & outreach**:

- **Headline Formula:** \`Target Role | Core Verified Stack | Focus Area\` (e.g., \`Frontend Developer | TypeScript, React, Accessibility\`).
- **About Section:** 3 short paragraphs covering what you build, 2–3 real projects or wins, and what roles you are exploring.
- **Cold Outreach Template:**
\`\`\`text
Hi [Name], I noticed your team's work on [specific product/post]. I'm a [your background] experienced in [2 verified skills] and recently applied for [Role]. Would appreciate any advice on what your team values most in candidates.
\`\`\``;
  }

  return `I'm **CareerLens AI Mentor** — your personal AI career guide. Here is how I can help you right now:

- **Resume & ATS Audit:** Explain your score and refine weak bullets truthfully.
- **Skill Gaps & Roadmaps:** Prioritize what to learn next for **${role}**.
- **Interview Coaching:** Practice Technical, Behavioral (STAR), HR, and Situational answers.
- **LinkedIn & Outreach:** Craft clear, authentic headlines and recruiter messages.

Try clicking a suggested prompt chip below or switching to **Voice Mode** to talk through your career goals naturally. *(Currently running in Demo Mode — add \`GEMINI_API_KEY\` for live Gemini intelligence.)*`;
}
