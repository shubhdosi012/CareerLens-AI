import type {
  BulletImprovement,
  CategoryScore,
  InterviewQuestion,
  JobMatchResult,
  QualitySectionFeedback,
  ResumeAnalysisResult,
  SkillEntry,
  SkillGapResult,
} from "../src/types/career";

const KNOWN_TECH_SKILLS = [
  "TypeScript",
  "JavaScript",
  "React",
  "Next.js",
  "Node.js",
  "Python",
  "SQL",
  "PostgreSQL",
  "MongoDB",
  "Docker",
  "Kubernetes",
  "AWS",
  "GCP",
  "Azure",
  "Tailwind CSS",
  "GraphQL",
  "REST APIs",
  "Git",
  "CI/CD",
  "TensorFlow",
  "PyTorch",
  "Scikit-learn",
  "Pandas",
  "NumPy",
  "Tableau",
  "Power BI",
  "Figma",
  "UI/UX Design",
  "Design Systems",
  "Cybersecurity",
  "SIEM",
  "Linux",
  "Java",
  "Go",
  "C++",
  "Redis",
  "Testing",
  "Jest",
  "Playwright",
  "Supabase",
  "HTML",
  "CSS",
];

const KNOWN_SOFT_SKILLS = [
  "Leadership",
  "Communication",
  "Cross-functional Collaboration",
  "Problem Solving",
  "Agile",
  "Mentoring",
  "Stakeholder Management",
  "Project Management",
  "System Thinking",
  "Adaptability",
];

const ROLE_SKILL_BENCHMARKS: Record<string, string[]> = {
  "software": ["TypeScript", "React", "Node.js", "SQL", "Git", "REST APIs", "Testing", "Docker", "CI/CD", "System Thinking"],
  "frontend": ["TypeScript", "React", "Next.js", "Tailwind CSS", "HTML", "CSS", "Testing", "Figma", "REST APIs", "Accessibility"],
  "web": ["TypeScript", "React", "Node.js", "HTML", "CSS", "Tailwind CSS", "SQL", "REST APIs", "Git", "CI/CD"],
  "data": ["Python", "SQL", "Pandas", "NumPy", "Tableau", "Power BI", "PostgreSQL", "Communication", "Stakeholder Management"],
  "ai": ["Python", "PyTorch", "TensorFlow", "Scikit-learn", "SQL", "Docker", "REST APIs", "Pandas", "NumPy", "System Thinking"],
  "ml": ["Python", "PyTorch", "TensorFlow", "Scikit-learn", "SQL", "Docker", "Pandas", "NumPy", "AWS", "System Thinking"],
  "ui": ["Figma", "UI/UX Design", "Design Systems", "HTML", "CSS", "Communication", "Cross-functional Collaboration", "Problem Solving"],
  "ux": ["Figma", "UI/UX Design", "Design Systems", "Communication", "Cross-functional Collaboration", "Stakeholder Management"],
  "cyber": ["Cybersecurity", "Linux", "SIEM", "Python", "AWS", "Problem Solving", "Communication", "Networking"],
  "product": ["Stakeholder Management", "SQL", "Agile", "Communication", "Cross-functional Collaboration", "Leadership", "Figma"],
};

function uid(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

function getTargetSkillsForRole(role: string, jd = ""): string[] {
  const lower = `${role} ${jd}`.toLowerCase();
  const matched = new Set<string>();

  for (const [key, list] of Object.entries(ROLE_SKILL_BENCHMARKS)) {
    if (lower.includes(key)) {
      list.forEach((s) => matched.add(s));
    }
  }

  for (const skill of [...KNOWN_TECH_SKILLS, ...KNOWN_SOFT_SKILLS]) {
    if (jd.toLowerCase().includes(skill.toLowerCase())) {
      matched.add(skill);
    }
  }

  if (matched.size === 0) {
    ROLE_SKILL_BENCHMARKS.software.forEach((s) => matched.add(s));
  }

  return Array.from(matched).slice(0, 14);
}

function detectSkillsInText(text: string): string[] {
  const lower = text.toLowerCase();
  const found: string[] = [];
  for (const skill of [...KNOWN_TECH_SKILLS, ...KNOWN_SOFT_SKILLS]) {
    const escaped = skill.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, "i");
    if (regex.test(lower)) {
      found.push(skill);
    }
  }
  return found;
}

function extractCandidateBullets(text: string): string[] {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 24 && l.length < 220);

  const bulletLines = lines.filter(
    (l) => /^[-•*▪]/.test(l) || /^(built|developed|led|designed|managed|worked|helped|created|implemented|analyzed)/i.test(l)
  );

  return (bulletLines.length > 0 ? bulletLines : lines).slice(0, 3);
}

export function analyzeResumeDeterministic(params: {
  resumeText: string;
  fileName: string;
  targetRole: string;
  targetIndustry: string;
  experienceLevel: string;
  jobDescription?: string;
}): ResumeAnalysisResult {
  const { resumeText, fileName, targetRole, targetIndustry, experienceLevel, jobDescription = "" } = params;
  const cleanText = resumeText.trim();
  const lower = cleanText.toLowerCase();
  const words = cleanText.split(/\s+/).filter(Boolean);
  const wordCount = words.length;

  const hasSummary = /\b(summary|profile|objective|about)\b/i.test(cleanText);
  const hasExperience = /\b(experience|employment|work history|internship)\b/i.test(cleanText);
  const hasEducation = /\b(education|university|bachelor|master|b\.tech|b\.sc|degree)\b/i.test(cleanText);
  const hasSkillsSection = /\b(skills|technologies|tech stack|competencies)\b/i.test(cleanText);
  const hasEmail = /[\w.-]+@[\w.-]+\.\w+/.test(cleanText);
  const metricMatches = cleanText.match(/\b\d+(?:\.\d+)?%|\$\d+|\b\d+\s*(?:users|clients|ms|x|hours|projects|days|weeks)\b/gi) || [];

  const detectedSkills = detectSkillsInText(cleanText);
  const targetSkills = getTargetSkillsForRole(targetRole, jobDescription);

  const matchingSkills = targetSkills.filter((s) =>
    detectedSkills.some((d) => d.toLowerCase() === s.toLowerCase())
  );
  const missingSkills = targetSkills.filter(
    (s) => !detectedSkills.some((d) => d.toLowerCase() === s.toLowerCase())
  );
  const recommendedSkills = missingSkills.slice(0, 6);

  const structureScore = Math.min(
    25,
    (hasSummary ? 6 : 2) +
      (hasExperience ? 7 : 2) +
      (hasEducation ? 6 : 2) +
      (hasSkillsSection ? 4 : 1) +
      (hasEmail ? 2 : 0)
  );
  const keywordScore = Math.min(
    30,
    Math.round((matchingSkills.length / Math.max(1, targetSkills.length)) * 26) + (detectedSkills.length >= 5 ? 4 : 1)
  );
  const impactScore = Math.min(25, 8 + Math.min(12, metricMatches.length * 3) + (wordCount >= 220 && wordCount <= 950 ? 5 : 2));
  const clarityScore = Math.min(20, (wordCount >= 180 ? 12 : 7) + (cleanText.includes("\n") ? 5 : 2) + (hasSummary ? 3 : 0));

  const atsScore = Math.max(38, Math.min(96, structureScore + keywordScore + impactScore + clarityScore));

  const categoryScores: CategoryScore[] = [
    {
      category: "Keyword & Role Relevance",
      score: keywordScore,
      maxScore: 30,
      summary: `${matchingSkills.length} of ${targetSkills.length} target keywords for ${targetRole} were detected in your text.`,
    },
    {
      category: "Impact & Quantification",
      score: impactScore,
      maxScore: 25,
      summary:
        metricMatches.length > 0
          ? `Detected ${metricMatches.length} measurable metric indicator(s) supporting your experience.`
          : "Few measurable outcomes detected. Add truthful metrics (scale, latency, volume, or time saved) where accurate.",
    },
    {
      category: "ATS Structure & Sections",
      score: structureScore,
      maxScore: 25,
      summary: `Standard headings check: Summary (${hasSummary ? "Yes" : "Missing"}), Experience (${hasExperience ? "Yes" : "Missing"}), Skills (${hasSkillsSection ? "Yes" : "Missing"}), Education (${hasEducation ? "Yes" : "Missing"}).`,
    },
    {
      category: "Clarity & Length Balance",
      score: clarityScore,
      maxScore: 20,
      summary: `Extracted ${wordCount} words. Ideal ATS-friendly resumes typically range from 350 to 800 focused words.`,
    },
  ];

  const qualityFeedback: QualitySectionFeedback[] = [
    {
      section: "Formatting",
      status: cleanText.split("\n").length > 8 && wordCount >= 180 ? "Strong" : "Needs Polish",
      score: Math.round((structureScore / 25) * 100),
      feedback: "Ensure single-column layout, standard section headers, and consistent date alignment so parsers read every entry reliably.",
    },
    {
      section: "Content Quality",
      status: metricMatches.length >= 2 ? "Strong" : "Needs Polish",
      score: Math.round((impactScore / 25) * 100),
      feedback:
        metricMatches.length >= 2
          ? "Your bullet points include concrete evidence. Keep leading each bullet with an active verb."
          : "Strengthen bullets with action verbs and verifiable scope (e.g., team size, throughput, or reliability gains) without exaggerating.",
    },
    {
      section: "Professional Summary",
      status: hasSummary ? "Strong" : "Attention",
      score: hasSummary ? 82 : 52,
      feedback: hasSummary
        ? "Summary section detected. Tailor the opening sentence directly to the target role and core strengths."
        : "No dedicated summary header found. Adding a concise 2–3 line summary clarifies your focus immediately.",
    },
    {
      section: "Skills Section",
      status: hasSkillsSection && detectedSkills.length >= 5 ? "Strong" : "Needs Polish",
      score: Math.min(95, 55 + detectedSkills.length * 4),
      feedback: `Identified ${detectedSkills.length} recognizable skills. Group them cleanly (Languages, Frameworks, Tools) for fast scanning.`,
    },
    {
      section: "Experience Section",
      status: hasExperience ? "Strong" : "Attention",
      score: hasExperience ? 80 : 48,
      feedback: hasExperience
        ? "Experience section detected. Prioritize bullets most relevant to the target job description."
        : "Include an explicit Experience or Projects section detailing what you built, owned, and delivered.",
    },
    {
      section: "Education Section",
      status: hasEducation ? "Strong" : "Needs Polish",
      score: hasEducation ? 86 : 60,
      feedback: hasEducation
        ? "Education credentials are present and clearly detectable."
        : "Make sure degree title, institution, and graduation year are clearly labeled.",
    },
    {
      section: "Keyword Relevance",
      status: matchingSkills.length >= 4 ? "Strong" : "Needs Polish",
      score: Math.round((keywordScore / 30) * 100),
      feedback:
        missingSkills.length > 0
          ? `Consider highlighting truthful experience with: ${missingSkills.slice(0, 4).join(", ")} if applicable.`
          : "Strong alignment with standard role keywords.",
    },
  ];

  const candidateBullets = extractCandidateBullets(cleanText);
  const bulletImprovements: BulletImprovement[] =
    candidateBullets.length > 0
      ? candidateBullets.map((b) => {
          const cleanBullet = b.replace(/^[-•*▪]\s*/, "");
          return {
            original: cleanBullet,
            improved: `Spearheaded ${cleanBullet.charAt(0).toLowerCase() + cleanBullet.slice(1).replace(/\.$/, "")}, resulting in [insert verified impact/metric] for [team or user group].`,
            rationale:
              "Replaces passive phrasing with an action verb and leaves a bracketed placeholder for truthful, verifiable metrics without inventing facts.",
          };
        })
      : [
          {
            original: "Responsible for building web features and fixing bugs for the team.",
            improved:
              "Delivered [X] production web features and resolved [Y] defects across [stack], improving release reliability for [user group].",
            rationale: "Demonstrates how to frame verified work with clear ownership and bracketed placeholders for real numbers.",
          },
        ];

  const techCount = detectedSkills.filter((s) => KNOWN_TECH_SKILLS.includes(s)).length;
  const softCount = detectedSkills.filter((s) => KNOWN_SOFT_SKILLS.includes(s)).length;

  return {
    id: uid("ana"),
    createdAt: new Date().toISOString(),
    fileName,
    targetRole,
    targetIndustry,
    experienceLevel,
    jobDescription,
    resumeExcerpt: cleanText.slice(0, 420),
    mode: "demo",
    modeLabel: "Demo Mode — Deterministic Local Analysis (Configure GEMINI_API_KEY for live Gemini AI)",
    isPublic: false,
    shareSlug: uid("share"),
    atsScore,
    scoreExplanation: `Calculated from Keyword & Role Relevance (${keywordScore}/30), Impact & Quantification (${impactScore}/25), ATS Structure (${structureScore}/25), and Clarity & Length (${clarityScore}/20) based on your ${wordCount}-word extracted resume text.`,
    categoryScores,
    qualityFeedback,
    detectedSkills: detectedSkills.length > 0 ? detectedSkills : ["Communication", "Problem Solving"],
    matchingSkills,
    missingSkills,
    recommendedSkills,
    skillCategories: [
      { category: "Core Technical", detectedCount: techCount, targetCount: Math.max(techCount + 2, 8) },
      { category: "Tools & Cloud", detectedCount: Math.max(1, Math.floor(techCount * 0.45)), targetCount: 5 },
      { category: "Soft & Leadership", detectedCount: Math.max(1, softCount), targetCount: 4 },
      { category: "Domain Keywords", detectedCount: matchingSkills.length, targetCount: targetSkills.length },
    ],
    bulletImprovements,
    improvedSummary: `${experienceLevel} ${targetRole} candidate in ${targetIndustry} with verified experience across ${
      (detectedSkills.slice(0, 4).join(", ") || "core technical workflows")
    }. Focused on delivering measurable, reliable outcomes aligned with ${targetRole} responsibilities.`,
    actionableRecommendations: [
      hasSummary
        ? "Tailor the first two lines of your professional summary to mirror the exact terminology of the target role."
        : "Add a 2–3 sentence Professional Summary at the top highlighting your years of focus and core stack.",
      missingSkills.length > 0
        ? `Only if you genuinely have hands-on experience, surface keywords like ${missingSkills.slice(0, 4).join(", ")} in your Skills or Project bullets.`
        : "Your keyword coverage matches core role expectations well.",
      "Keep bullet points concise (1–2 lines) starting with strong action verbs and truthful outcomes.",
    ],
    keywordSuggestions: recommendedSkills.length > 0 ? recommendedSkills : targetSkills.slice(0, 5),
  };
}

export function matchJobDeterministic(params: {
  resumeText: string;
  companyName: string;
  roleTitle: string;
  jobDescription: string;
}): JobMatchResult {
  const { resumeText, companyName, roleTitle, jobDescription } = params;
  const resumeLower = resumeText.toLowerCase();
  const jdSkills = getTargetSkillsForRole(roleTitle, jobDescription);
  const jdKeywords = Array.from(
    new Set([
      ...jdSkills,
      ...(jobDescription
        .match(/\b[A-Za-z][A-Za-z0-9+#.-]{3,}\b/g)
        ?.filter((w) =>
          [
            "architecture",
            "scalable",
            "microservices",
            "analytics",
            "accessibility",
            "performance",
            "collaboration",
            "deployment",
            "automation",
            "security",
          ].includes(w.toLowerCase())
        ) || []),
    ])
  );

  const matchedKeywords = jdKeywords.filter((k) => resumeLower.includes(k.toLowerCase()));
  const missingKeywords = jdKeywords.filter((k) => !resumeLower.includes(k.toLowerCase()));

  const ratio = matchedKeywords.length / Math.max(1, jdKeywords.length);
  const matchPercentage = Math.max(34, Math.min(94, Math.round(38 + ratio * 56)));

  return {
    id: uid("match"),
    createdAt: new Date().toISOString(),
    companyName,
    roleTitle,
    jobDescription,
    matchPercentage,
    mode: "demo",
    modeLabel: "Demo Mode — Deterministic Local Comparison (Configure GEMINI_API_KEY for live Gemini AI)",
    disclaimer:
      "Estimated compatibility score based on keyword overlap and structural heuristics. This is not an official employer ATS screening result.",
    matchedKeywords,
    missingKeywords,
    relevantExperienceHighlights:
      matchedKeywords.length > 0
        ? [
            `Direct overlap detected on ${matchedKeywords.slice(0, 4).join(", ")}.`,
            `Resume vocabulary aligns at ${Math.round(ratio * 100)}% keyword coverage against the pasted ${roleTitle} description.`,
          ]
        : ["Limited direct keyword overlap found. Review the missing keywords below and highlight truthful matching projects."],
    skillsCompatibilitySummary: `Matched ${matchedKeywords.length} of ${jdKeywords.length} extracted role keywords for ${roleTitle} at ${companyName}.`,
    recommendations: [
      missingKeywords.length > 0
        ? `Review missing terms (${missingKeywords.slice(0, 5).join(", ")}) and include only those you authentically possess.`
        : "Strong keyword coverage — focus on tailoring your top 3 bullets to the team's primary outcomes.",
      "Mirror exact phrasing from the job description where it accurately reflects your prior work.",
      "Prepare specific examples for the top requirements listed in the first half of the job description.",
    ],
    comparisonChart: [
      { dimension: "Core Skills", candidateScore: Math.min(95, Math.round(ratio * 100) + 12), roleBenchmark: 85 },
      { dimension: "Domain Terms", candidateScore: Math.min(92, Math.round(ratio * 90) + 15), roleBenchmark: 80 },
      { dimension: "Role Alignment", candidateScore: matchPercentage, roleBenchmark: 82 },
      { dimension: "Impact Clarity", candidateScore: Math.min(90, 62 + (resumeText.match(/\d+%/g)?.length || 0) * 8), roleBenchmark: 78 },
    ],
  };
}

export function analyzeSkillGapDeterministic(params: {
  resumeText: string;
  targetRole: string;
  experienceLevel: string;
}): SkillGapResult {
  const { resumeText, targetRole } = params;
  const detected = detectSkillsInText(resumeText);
  const targetList = getTargetSkillsForRole(targetRole);

  const entries: SkillEntry[] = [];
  for (const name of detected.slice(0, 8)) {
    const isSoft = KNOWN_SOFT_SKILLS.includes(name);
    entries.push({
      id: uid("sk"),
      name,
      category: isSoft ? "Soft" : "Technical",
      status: "Current",
      level: "Intermediate",
      targetLevel: "Advanced",
      progress: 72,
      learningTopic: `Production patterns and architecture depth in ${name}`,
    });
  }

  for (const name of targetList) {
    if (!detected.some((d) => d.toLowerCase() === name.toLowerCase())) {
      const isSoft = KNOWN_SOFT_SKILLS.includes(name);
      entries.push({
        id: uid("sk"),
        name,
        category: isSoft ? "Soft" : "Technical",
        status: "Missing",
        level: "Beginner",
        targetLevel: "Intermediate",
        progress: 20,
        learningTopic: `Foundational hands-on project using ${name} for ${targetRole}`,
      });
    }
  }

  const currentCount = entries.filter((e) => e.status === "Current").length;
  const readinessScore = Math.max(40, Math.min(92, Math.round((currentCount / Math.max(1, entries.length)) * 100)));

  return {
    targetRole,
    mode: "demo",
    modeLabel: "Demo Mode — Deterministic Skill Mapping (Configure GEMINI_API_KEY for live Gemini AI)",
    readinessScore,
    skills: entries,
    radarData: [
      { subject: "Core Stack", current: Math.min(95, 52 + currentCount * 5), target: 90 },
      { subject: "Architecture", current: 58, target: 84 },
      { subject: "Tooling & DevOps", current: detected.some((s) => ["Docker", "CI/CD", "Git"].includes(s)) ? 74 : 45, target: 80 },
      { subject: "Testing & QA", current: detected.some((s) => ["Testing", "Jest", "Playwright"].includes(s)) ? 75 : 42, target: 78 },
      { subject: "Communication", current: 76, target: 88 },
      { subject: "Domain Depth", current: readinessScore, target: 86 },
    ],
    learningSuggestions: entries
      .filter((e) => e.status === "Missing")
      .slice(0, 4)
      .map((e) => `Build a focused mini-project applying ${e.name} to solidify practical fluency for ${targetRole}.`),
  };
}

export function improveResumeDeterministic(params: {
  type: "summary" | "bullet";
  content: string;
  targetRole: string;
}): { improved: string; rationale: string; modeLabel: string } {
  const trimmed = params.content.trim();
  if (params.type === "summary") {
    return {
      improved: `Results-oriented ${params.targetRole} focused on turning complex requirements into dependable solutions. ${trimmed.replace(/\.$/, "")}, with an emphasis on clear collaboration, maintainability, and measurable delivery.`,
      rationale: "Sharpens positioning around your target role while keeping every claim strictly faithful to your original summary.",
      modeLabel: "Demo Mode — Local Refiner (Configure GEMINI_API_KEY for live Gemini AI)",
    };
  }
  const clean = trimmed.replace(/^[-•*▪]\s*/, "").replace(/\.$/, "");
  return {
    improved: `Executed ${clean.charAt(0).toLowerCase() + clean.slice(1)}, contributing to [insert verified metric or outcome] across [team/scope].`,
    rationale: "Applies strong action-verb framing and adds bracketed metric slots so you only insert real numbers.",
    modeLabel: "Demo Mode — Local Refiner (Configure GEMINI_API_KEY for live Gemini AI)",
  };
}

export function generateInterviewDeterministic(params: {
  targetRole: string;
  experienceLevel: string;
}): { mode: "demo"; modeLabel: string; questions: InterviewQuestion[] } {
  const { targetRole, experienceLevel } = params;
  return {
    mode: "demo",
    modeLabel: "Demo Mode — Deterministic Question Bank (Configure GEMINI_API_KEY for live Gemini AI)",
    questions: [
      {
        id: uid("q"),
        category: "Technical",
        question: `Walk through a challenging technical system or feature you built that best prepares you for a ${targetRole} role at the ${experienceLevel} level.`,
        whyAsked: "Evaluates architectural judgment, trade-off reasoning, and genuine hands-on ownership.",
        answerFramework: [
          "Context: State the problem constraints and scale.",
          "Approach: Explain why you chose your design over alternatives.",
          "Execution: Highlight concrete implementation hurdles you solved.",
          "Outcome: Share verified results or lessons learned.",
        ],
        userAnswer: "",
      },
      {
        id: uid("q"),
        category: "Behavioral",
        question: "Tell me about a time you disagreed with a teammate or stakeholder on a technical or product decision. How did you resolve it?",
        whyAsked: "Assesses communication maturity, empathy, and evidence-based decision-making.",
        answerFramework: [
          "Situation: Briefly frame the disagreement without blaming anyone.",
          "Task: Clarify the shared goal you both wanted to protect.",
          "Action: Describe how you gathered data, listened, and aligned.",
          "Result: Summarize the final decision and team relationship.",
        ],
        userAnswer: "",
      },
      {
        id: uid("q"),
        category: "Situational",
        question: `Imagine you join as ${targetRole} and inherit a high-priority module with sparse documentation and recurring bugs. What are your first 14 days?`,
        whyAsked: "Tests debugging methodology, prioritization, and pragmatic risk reduction.",
        answerFramework: [
          "Triage: Reproduce top issues and establish observability/logging.",
          "Stabilize: Add characterization tests before refactoring.",
          "Collaborate: Interview existing contributors for tribal knowledge.",
          "Document: Leave clear runbooks and incremental improvements.",
        ],
        userAnswer: "",
      },
      {
        id: uid("q"),
        category: "HR",
        question: `Why are you targeting ${targetRole} right now, and what kind of team environment helps you do your best work?`,
        whyAsked: "Checks career intentionality, culture fit, and growth alignment.",
        answerFramework: [
          "Trajectory: Connect past wins to this next logical step.",
          "Motivation: Highlight intrinsic interest in the craft and domain.",
          "Environment: Mention collaboration norms you thrive in.",
        ],
        userAnswer: "",
      },
    ],
  };
}

export function evaluateAnswerDeterministic(params: {
  question: string;
  userAnswer: string;
}): {
  clarityScore: number;
  strengths: string[];
  improvements: string[];
  suggestedOutline: string;
  modeLabel: string;
} {
  const words = params.userAnswer.trim().split(/\s+/).filter(Boolean).length;
  const hasMetrics = /\d+/.test(params.userAnswer);
  const clarityScore = Math.max(45, Math.min(92, 48 + Math.min(28, Math.floor(words / 4)) + (hasMetrics ? 12 : 0)));

  return {
    clarityScore,
    strengths: [
      words >= 45
        ? "Good detail depth — your response provides sufficient context for an interviewer to follow."
        : "Concise opening — easy to expand with one concrete example.",
      hasMetrics
        ? "Includes concrete numbers or scope indicators, which makes the story more credible."
        : "Clear conversational tone.",
    ],
    improvements: [
      !hasMetrics
        ? "Add one real, verifiable metric or concrete outcome from your experience to anchor the result."
        : "Double-check that your opening sentence clearly states your personal ownership ('I' vs 'we').",
      "Close with a crisp takeaway explaining what you would repeat or improve next time.",
    ],
    suggestedOutline:
      "1) 1-sentence context -> 2) Specific challenge -> 3) Your concrete actions & trade-offs -> 4) Verified outcome. (Note: AI feedback is practice guidance only and does not guarantee interview success.)",
    modeLabel: "Demo Mode — Local Answer Coach (Configure GEMINI_API_KEY for live Gemini AI)",
  };
}
