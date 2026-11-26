import type {
  ActivityItem,
  CareerTrack,
  JobApplication,
  JobMatchResult,
  NotificationItem,
  ResumeAnalysisResult,
  ResumeBuilderData,
  SkillGapResult,
} from "@/types/career";

export const SAMPLE_RESUME_TEXT = `Aarav Mehta
San Francisco, CA | aarav.mehta@example.com | github.com/aarav-demo

PROFESSIONAL SUMMARY
Full-Stack Software Engineer with 4 years of experience building TypeScript, React, and Node.js web applications, REST APIs, and PostgreSQL data layers for SaaS teams.

SKILLS
TypeScript, JavaScript, React, Next.js, Node.js, PostgreSQL, SQL, Tailwind CSS, REST APIs, Git, Docker, Jest, Agile

EXPERIENCE
Software Engineer — NovaCloud Systems (2023 – Present)
- Built modular React and TypeScript dashboard views used by 18,000+ monthly active users, cutting client bundle size by 28%.
- Designed PostgreSQL schema migrations and Node.js API endpoints with input validation, reducing p95 endpoint latency from 420ms to 165ms.
- Partnered with product designers and QA engineers to ship automated Jest integration tests across core billing workflows.

Junior Frontend Developer — PixelCraft Studio (2021 – 2023)
- Developed responsive marketing and onboarding pages using React, Tailwind CSS, and accessible semantic HTML.
- Improved Lighthouse accessibility score from 74 to 96 by fixing keyboard focus management and contrast issues.

EDUCATION
B.S. in Computer Science — University of California, Davis (2017 – 2021)`;

export const DEMO_ANALYSES: ResumeAnalysisResult[] = [
  {
    id: "ana_demo_1",
    createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
    fileName: "Aarav_Mehta_SWE_Sample.pdf",
    targetRole: "Senior Frontend Engineer",
    targetIndustry: "Technology & SaaS",
    experienceLevel: "Mid-Level (3-5 yrs)",
    resumeExcerpt: SAMPLE_RESUME_TEXT.slice(0, 420),
    mode: "demo",
    modeLabel: "Demo Mode — Sample Data (Run your own resume to generate fresh analysis)",
    isPublic: true,
    shareSlug: "demo-swe-report",
    atsScore: 84,
    scoreExplanation:
      "Sample breakdown: Strong keyword overlap (26/30), measurable impact metrics like 28% bundle reduction & 165ms latency (21/25), clean ATS sections (21/25), and focused length (16/20).",
    categoryScores: [
      { category: "Keyword & Role Relevance", score: 26, maxScore: 30, summary: "Matched TypeScript, React, Next.js, Tailwind CSS, Jest." },
      { category: "Impact & Quantification", score: 21, maxScore: 25, summary: "3 strong quantitative outcomes detected." },
      { category: "ATS Structure & Sections", score: 21, maxScore: 25, summary: "All standard headings detected cleanly." },
      { category: "Clarity & Length Balance", score: 16, maxScore: 20, summary: "Concise, scannable formatting." },
    ],
    qualityFeedback: [
      { section: "Formatting", status: "Strong", score: 90, feedback: "Clean hierarchy and single-column text flow." },
      { section: "Content Quality", status: "Strong", score: 86, feedback: "Good action verbs paired with concrete performance outcomes." },
      { section: "Professional Summary", status: "Strong", score: 84, feedback: "Clearly states years of experience and primary stack." },
      { section: "Skills Section", status: "Strong", score: 88, feedback: "Well-grouped core web engineering technologies." },
      { section: "Experience Section", status: "Strong", score: 85, feedback: "Clear metrics; consider adding architecture mentorship examples if true." },
      { section: "Education Section", status: "Strong", score: 92, feedback: "Degree and university clearly listed." },
      { section: "Keyword Relevance", status: "Needs Polish", score: 74, feedback: "If you have real experience with CI/CD, GraphQL, or Playwright, surface them." },
    ],
    detectedSkills: ["TypeScript", "JavaScript", "React", "Next.js", "Node.js", "PostgreSQL", "Tailwind CSS", "REST APIs", "Git", "Docker", "Jest", "Agile"],
    matchingSkills: ["TypeScript", "React", "Next.js", "Tailwind CSS", "REST APIs", "Jest"],
    missingSkills: ["CI/CD", "Playwright", "GraphQL", "Design Systems"],
    recommendedSkills: ["CI/CD", "Playwright", "Design Systems", "Web Performance"],
    skillCategories: [
      { category: "Core Technical", detectedCount: 8, targetCount: 10 },
      { category: "Tools & Cloud", detectedCount: 3, targetCount: 5 },
      { category: "Soft & Leadership", detectedCount: 2, targetCount: 4 },
      { category: "Domain Keywords", detectedCount: 6, targetCount: 9 },
    ],
    bulletImprovements: [
      {
        original: "Partnered with product designers and QA engineers to ship automated Jest integration tests across core billing workflows.",
        improved: "Collaborated with Design and QA to launch automated Jest integration coverage for billing workflows, preventing [X] regressions prior to release.",
        rationale: "Keeps your verified collaboration while highlighting defect prevention with an optional verified metric slot.",
      },
    ],
    improvedSummary:
      "Full-Stack & Frontend Software Engineer with 4 years of verified experience building TypeScript, React, and Next.js applications, achieving measurable bundle-size and API latency improvements across SaaS products.",
    actionableRecommendations: [
      "Surface CI/CD or E2E testing workflows if you contributed to deployment pipelines.",
      "Keep your top 3 bullets ordered by relevance to Senior Frontend roles.",
    ],
    keywordSuggestions: ["CI/CD", "Playwright", "Design Systems", "Accessibility"],
  },
  {
    id: "ana_demo_2",
    createdAt: new Date(Date.now() - 86400000 * 9).toISOString(),
    fileName: "Aarav_Mehta_v1_Draft.pdf",
    targetRole: "Frontend Developer",
    targetIndustry: "Technology & SaaS",
    experienceLevel: "Mid-Level (3-5 yrs)",
    resumeExcerpt: SAMPLE_RESUME_TEXT.slice(0, 320),
    mode: "demo",
    modeLabel: "Demo Mode — Sample Historical Baseline",
    isPublic: false,
    shareSlug: "demo-baseline-v1",
    atsScore: 71,
    scoreExplanation: "Earlier baseline draft before adding quantified performance metrics and cleaner section headers.",
    categoryScores: [
      { category: "Keyword & Role Relevance", score: 21, maxScore: 30, summary: "Core React/TS terms present." },
      { category: "Impact & Quantification", score: 14, maxScore: 25, summary: "Only 1 metric included." },
      { category: "ATS Structure & Sections", score: 20, maxScore: 25, summary: "Missing clear summary header." },
      { category: "Clarity & Length Balance", score: 16, maxScore: 20, summary: "Good length." },
    ],
    qualityFeedback: [
      { section: "Formatting", status: "Strong", score: 82, feedback: "Clean layout." },
      { section: "Content Quality", status: "Needs Polish", score: 66, feedback: "Add verified metrics." },
      { section: "Professional Summary", status: "Attention", score: 58, feedback: "Needs sharper role focus." },
      { section: "Skills Section", status: "Strong", score: 78, feedback: "Good baseline list." },
      { section: "Experience Section", status: "Needs Polish", score: 68, feedback: "Rewrite passive bullets." },
      { section: "Education Section", status: "Strong", score: 88, feedback: "Clear credentials." },
      { section: "Keyword Relevance", status: "Needs Polish", score: 70, feedback: "Align with JD." },
    ],
    detectedSkills: ["TypeScript", "React", "Node.js", "HTML", "CSS", "Git"],
    matchingSkills: ["TypeScript", "React", "Git"],
    missingSkills: ["Next.js", "Testing", "CI/CD"],
    recommendedSkills: ["Next.js", "Testing", "CI/CD"],
    skillCategories: [
      { category: "Core Technical", detectedCount: 5, targetCount: 9 },
      { category: "Tools & Cloud", detectedCount: 1, targetCount: 4 },
      { category: "Soft & Leadership", detectedCount: 1, targetCount: 4 },
      { category: "Domain Keywords", detectedCount: 3, targetCount: 8 },
    ],
    bulletImprovements: [],
    improvedSummary: "Frontend Developer specializing in TypeScript and React interfaces.",
    actionableRecommendations: ["Add a focused summary and quantify key deliverables."],
    keywordSuggestions: ["Next.js", "Testing", "Accessibility"],
  },
];

export const DEMO_JOB_MATCHES: JobMatchResult[] = [
  {
    id: "match_demo_1",
    createdAt: new Date(Date.now() - 86400000).toISOString(),
    companyName: "Linear (Sample Posting)",
    roleTitle: "Product Frontend Engineer",
    jobDescription: "Seeking an engineer fluent in TypeScript, React, Design Systems, Web Performance, and Testing...",
    matchPercentage: 81,
    mode: "demo",
    modeLabel: "Demo Mode — Illustrative Sample Match",
    disclaimer: "Estimated compatibility score for demo purposes. Not an official employer ATS screening result.",
    matchedKeywords: ["TypeScript", "React", "Tailwind CSS", "Jest", "Accessibility"],
    missingKeywords: ["Design Systems", "Playwright", "GraphQL"],
    relevantExperienceHighlights: [
      "28% client bundle size reduction directly demonstrates web performance rigor.",
      "Lighthouse accessibility improvement (74 -> 96) aligns strongly with product quality standards.",
    ],
    skillsCompatibilitySummary: "Strong match across core React/TypeScript execution; minor gaps on GraphQL and Playwright E2E.",
    recommendations: [
      "Highlight component library work if you built reusable UI primitives.",
      "Prepare an architecture walkthrough of your latency reduction work.",
    ],
    comparisonChart: [
      { dimension: "Core Skills", candidateScore: 86, roleBenchmark: 85 },
      { dimension: "Domain Terms", candidateScore: 76, roleBenchmark: 82 },
      { dimension: "Role Alignment", candidateScore: 81, roleBenchmark: 84 },
      { dimension: "Impact Clarity", candidateScore: 84, roleBenchmark: 78 },
    ],
  },
];

export const DEMO_SKILL_GAP: SkillGapResult = {
  targetRole: "Senior Frontend Engineer",
  mode: "demo",
  modeLabel: "Demo Mode — Sample Skill Profile",
  readinessScore: 76,
  skills: [
    { id: "sk1", name: "TypeScript", category: "Technical", status: "Current", level: "Advanced", targetLevel: "Advanced", progress: 88, learningTopic: "Advanced generics & type-level API design" },
    { id: "sk2", name: "React", category: "Technical", status: "Current", level: "Advanced", targetLevel: "Advanced", progress: 90, learningTopic: "Concurrent rendering & profiling" },
    { id: "sk3", name: "Node.js", category: "Technical", status: "Current", level: "Intermediate", targetLevel: "Intermediate", progress: 74, learningTopic: "Streaming & API resilience" },
    { id: "sk4", name: "Cross-functional Collaboration", category: "Soft", status: "Current", level: "Intermediate", targetLevel: "Advanced", progress: 78, learningTopic: "Technical RFC writing & alignment" },
    { id: "sk5", name: "Playwright E2E Testing", category: "Technical", status: "Missing", level: "Beginner", targetLevel: "Intermediate", progress: 30, learningTopic: "Reliable E2E suites in CI" },
    { id: "sk6", name: "Design Systems", category: "Technical", status: "Missing", level: "Beginner", targetLevel: "Intermediate", progress: 40, learningTopic: "Accessible Radix-based token architecture" },
    { id: "sk7", name: "CI/CD Pipelines", category: "Technical", status: "Missing", level: "Beginner", targetLevel: "Intermediate", progress: 35, learningTopic: "GitHub Actions caching & preview builds" },
    { id: "sk8", name: "Mentoring", category: "Soft", status: "Missing", level: "Beginner", targetLevel: "Intermediate", progress: 45, learningTopic: "Structured code review & pairing" },
  ],
  radarData: [
    { subject: "Core Stack", current: 88, target: 92 },
    { subject: "Architecture", current: 72, target: 86 },
    { subject: "Testing & QA", current: 58, target: 82 },
    { subject: "DevOps & CI", current: 50, target: 78 },
    { subject: "Collaboration", current: 80, target: 88 },
    { subject: "Domain Depth", current: 76, target: 85 },
  ],
  learningSuggestions: [
    "Add Playwright end-to-end tests to a personal full-stack project with GitHub Actions CI.",
    "Document a small accessible component library with design tokens and keyboard specs.",
  ],
};

export const CAREER_TRACKS: CareerTrack[] = [
  {
    id: "software-developer",
    title: "Software Developer",
    tagline: "Build reliable distributed backends, APIs, and scalable full-stack systems.",
    currentLevel: "Intermediate",
    targetRole: "Senior Software Engineer",
    estimatedWeeks: 8,
    skillsToLearn: ["System Design", "PostgreSQL Indexing", "Docker & CI/CD", "Automated Testing", "Observability"],
    milestones: [
      { id: "sd1", weekLabel: "Weeks 1–2", title: "Data Modeling & Query Performance", skillsCovered: ["PostgreSQL", "Indexing"], weeklyGoal: "Profile slow SQL queries and add composite indexes.", deliverable: "Benchmarked API latency report", completed: true },
      { id: "sd2", weekLabel: "Weeks 3–4", title: "Automated Testing & CI/CD", skillsCovered: ["Integration Testing", "GitHub Actions"], weeklyGoal: "Reach 80% critical-path test coverage in CI.", deliverable: "Green CI pipeline badge", completed: true },
      { id: "sd3", weekLabel: "Weeks 5–6", title: "Containerization & Observability", skillsCovered: ["Docker", "Structured Logging"], weeklyGoal: "Containerize service with health checks and metrics.", deliverable: "Production-ready Dockerfile & runbook", completed: false },
      { id: "sd4", weekLabel: "Weeks 7–8", title: "System Design & Trade-off Case Studies", skillsCovered: ["Caching", "Rate Limiting"], weeklyGoal: "Write two 1-page architecture RFCs.", deliverable: "Portfolio architecture write-up", completed: false },
    ],
  },
  {
    id: "data-analyst",
    title: "Data Analyst",
    tagline: "Turn messy operational datasets into executive decisions and clear narratives.",
    currentLevel: "Beginner",
    targetRole: "Product Data Analyst",
    estimatedWeeks: 8,
    skillsToLearn: ["Advanced SQL", "Python Pandas", "A/B Testing", "Tableau / Power BI", "Metric Framing"],
    milestones: [
      { id: "da1", weekLabel: "Weeks 1–2", title: "Window Functions & Cohort SQL", skillsCovered: ["SQL", "CTEs"], weeklyGoal: "Solve 15 retention and funnel SQL queries.", deliverable: "Public SQL analytics notebook", completed: true },
      { id: "da2", weekLabel: "Weeks 3–4", title: "Python Cleaning & Exploratory Analysis", skillsCovered: ["Pandas", "Data Cleaning"], weeklyGoal: "Clean and profile a multi-table SaaS dataset.", deliverable: "EDA summary notebook", completed: false },
      { id: "da3", weekLabel: "Weeks 5–6", title: "Executive Dashboards & Storytelling", skillsCovered: ["Tableau", "Power BI"], weeklyGoal: "Design an interactive KPI dashboard.", deliverable: "Published interactive dashboard", completed: false },
      { id: "da4", weekLabel: "Weeks 7–8", title: "Experimentation & Hypothesis Testing", skillsCovered: ["A/B Testing", "Statistics"], weeklyGoal: "Run power calculations and p-value critique.", deliverable: "Experiment readout memo", completed: false },
    ],
  },
  {
    id: "ai-ml-engineer",
    title: "AI/ML Engineer",
    tagline: "Ship reliable LLM workflows, evaluation harnesses, and production ML pipelines.",
    currentLevel: "Intermediate",
    targetRole: "Applied AI Engineer",
    estimatedWeeks: 10,
    skillsToLearn: ["PyTorch", "RAG Evaluation", "Structured LLM Outputs", "Vector Indexing", "FastAPI Serving"],
    milestones: [
      { id: "ai1", weekLabel: "Weeks 1–2", title: "ML Foundations & Feature Pipelines", skillsCovered: ["Scikit-learn", "Pandas"], weeklyGoal: "Train and cross-validate a baseline tabular model.", deliverable: "Reproducible training script", completed: true },
      { id: "ai2", weekLabel: "Weeks 3–5", title: "LLM Integration & Guardrails", skillsCovered: ["Structured JSON", "Prompt Evals"], weeklyGoal: "Build an automated eval dataset of 50 edge cases.", deliverable: "Eval benchmark report", completed: false },
      { id: "ai3", weekLabel: "Weeks 6–8", title: "Retrieval & Vector Search", skillsCovered: ["Embeddings", "pgvector"], weeklyGoal: "Measure retrieval precision@k across chunking strategies.", deliverable: "RAG evaluation repo", completed: false },
      { id: "ai4", weekLabel: "Weeks 9–10", title: "Model Serving & Latency Optimization", skillsCovered: ["FastAPI", "Docker"], weeklyGoal: "Containerize inference endpoint with caching.", deliverable: "Deployed API demo", completed: false },
    ],
  },
  {
    id: "web-developer",
    title: "Web Developer",
    tagline: "Craft high-speed, accessible, modern TypeScript web applications end to end.",
    currentLevel: "Intermediate",
    targetRole: "Full-Stack Web Developer",
    estimatedWeeks: 8,
    skillsToLearn: ["TypeScript", "React", "Next.js", "Web Accessibility", "Playwright"],
    milestones: [
      { id: "wd1", weekLabel: "Weeks 1–2", title: "TypeScript & State Architecture", skillsCovered: ["TypeScript", "React"], weeklyGoal: "Eliminate implicit any types and build custom hooks.", deliverable: "Typed component kit", completed: true },
      { id: "wd2", weekLabel: "Weeks 3–4", title: "Accessibility & Core Web Vitals", skillsCovered: ["WCAG AA", "Performance"], weeklyGoal: "Hit 95+ Lighthouse across Performance & Accessibility.", deliverable: "Performance audit log", completed: false },
      { id: "wd3", weekLabel: "Weeks 5–6", title: "Backend Auth & Postgres Persistence", skillsCovered: ["Supabase", "REST APIs"], weeklyGoal: "Implement RLS-protected CRUD flows.", deliverable: "Authenticated web app", completed: false },
      { id: "wd4", weekLabel: "Weeks 7–8", title: "End-to-End Testing & Deployment", skillsCovered: ["Playwright", "CI/CD"], weeklyGoal: "Automate smoke tests on every push.", deliverable: "Live production URL", completed: false },
    ],
  },
  {
    id: "ui-ux-designer",
    title: "UI/UX Designer",
    tagline: "Design intuitive product flows, scalable design systems, and validated prototypes.",
    currentLevel: "Beginner",
    targetRole: "Product Designer",
    estimatedWeeks: 8,
    skillsToLearn: ["Figma Variables", "Design Systems", "User Research", "Interaction Prototyping", "Accessibility"],
    milestones: [
      { id: "ux1", weekLabel: "Weeks 1–2", title: "Information Architecture & Flows", skillsCovered: ["User Flows", "Wireframing"], weeklyGoal: "Map end-to-end onboarding for a SaaS tool.", deliverable: "Annotated flow diagram", completed: true },
      { id: "ux2", weekLabel: "Weeks 3–4", title: "Tokenized Design System in Figma", skillsCovered: ["Figma", "Tokens"], weeklyGoal: "Create responsive components with auto-layout.", deliverable: "Component library file", completed: false },
      { id: "ux3", weekLabel: "Weeks 5–6", title: "Usability Testing & Synthesis", skillsCovered: ["User Interviews", "Synthesis"], weeklyGoal: "Run 5 structured usability sessions.", deliverable: "Findings & iteration deck", completed: false },
      { id: "ux4", weekLabel: "Weeks 7–8", title: "Case Study Storytelling", skillsCovered: ["Portfolio", "Metrics"], weeklyGoal: "Publish 2 outcome-focused case studies.", deliverable: "Updated design portfolio", completed: false },
    ],
  },
  {
    id: "cybersecurity-analyst",
    title: "Cybersecurity Analyst",
    tagline: "Defend cloud and enterprise infrastructure through threat detection and hardening.",
    currentLevel: "Beginner",
    targetRole: "SOC / Security Analyst",
    estimatedWeeks: 10,
    skillsToLearn: ["Linux Hardening", "SIEM & Log Triage", "Network Traffic Analysis", "IAM & Cloud Security", "Incident Response"],
    milestones: [
      { id: "cs1", weekLabel: "Weeks 1–2", title: "Networking & Packet Inspection", skillsCovered: ["TCP/IP", "Wireshark"], weeklyGoal: "Analyze HTTP/DNS anomalies in lab pcaps.", deliverable: "Packet triage report", completed: true },
      { id: "cs2", weekLabel: "Weeks 3–5", title: "Linux & Identity Hardening", skillsCovered: ["Linux", "IAM"], weeklyGoal: "Audit permissions, SSH configs, and least-privilege policies.", deliverable: "Hardening checklist", completed: false },
      { id: "cs3", weekLabel: "Weeks 6–8", title: "SIEM Detection Rules", skillsCovered: ["SIEM", "Threat Hunting"], weeklyGoal: "Write 5 detection queries for suspicious auth activity.", deliverable: "Detection playbook", completed: false },
      { id: "cs4", weekLabel: "Weeks 9–10", title: "Incident Response Simulation", skillsCovered: ["IR Playbooks", "Reporting"], weeklyGoal: "Complete a simulated tabletop breach postmortem.", deliverable: "Executive IR summary", completed: false },
    ],
  },
];

export const DEMO_APPLICATIONS: JobApplication[] = [
  {
    id: "app_1",
    companyName: "Linear (Sample)",
    roleTitle: "Product Frontend Engineer",
    status: "Interview",
    appliedDate: "2026-11-12",
    jobLink: "https://linear.app/careers",
    notes: "Completed technical screen; preparing architecture walkthrough.",
    location: "Remote",
    salaryRange: "$155k – $185k",
    updatedAt: new Date(Date.now() - 86400000).toISOString(),
  },
  {
    id: "app_2",
    companyName: "Vercel (Sample)",
    roleTitle: "DX Software Engineer",
    status: "Assessment",
    appliedDate: "2026-11-16",
    jobLink: "https://vercel.com/careers",
    notes: "Take-home performance optimization exercise due Friday.",
    location: "Remote / SF",
    salaryRange: "$160k – $190k",
    updatedAt: new Date(Date.now() - 86400000 * 2).toISOString(),
  },
  {
    id: "app_3",
    companyName: "Stripe (Sample)",
    roleTitle: "Full-Stack Engineer",
    status: "Applied",
    appliedDate: "2026-11-20",
    jobLink: "https://stripe.com/jobs",
    notes: "Tailored resume with Node.js latency reduction bullets.",
    location: "San Francisco, CA",
    salaryRange: "$165k – $195k",
    updatedAt: new Date(Date.now() - 86400000 * 3).toISOString(),
  },
  {
    id: "app_4",
    companyName: "Figma (Sample)",
    roleTitle: "Design Systems Engineer",
    status: "Wishlist",
    appliedDate: "2026-11-25",
    jobLink: "https://figma.com/careers",
    notes: "Reviewing Design Systems skill gap before applying.",
    location: "San Francisco, CA",
    salaryRange: "$155k – $185k",
    updatedAt: new Date(Date.now() - 86400000 * 4).toISOString(),
  },
];

export const DEMO_RESUME_VERSIONS: ResumeBuilderData[] = [
  {
    id: "res_v1",
    versionName: "SWE — Product Frontend (Sample)",
    updatedAt: new Date().toISOString(),
    template: "modern",
    fullName: "Aarav Mehta",
    headline: "Full-Stack & Product Frontend Engineer",
    email: "aarav.mehta@example.com",
    phone: "+1 (415) 555-0148",
    location: "San Francisco, CA",
    website: "github.com/aarav-demo",
    summary:
      "Software Engineer with 4 years of experience building TypeScript, React, and Node.js applications for SaaS teams, focused on responsive UX, accessibility, and measurable latency gains.",
    skills: ["TypeScript", "React", "Next.js", "Node.js", "PostgreSQL", "Tailwind CSS", "REST APIs", "Docker", "Jest"],
    experience: [
      {
        id: "exp1",
        company: "NovaCloud Systems",
        role: "Software Engineer",
        location: "San Francisco, CA",
        period: "2023 – Present",
        bullets: [
          "Built modular React and TypeScript dashboard views for 18,000+ monthly active users, cutting client bundle size by 28%.",
          "Designed PostgreSQL migrations and Node.js endpoints, reducing p95 latency from 420ms to 165ms.",
        ],
      },
      {
        id: "exp2",
        company: "PixelCraft Studio",
        role: "Junior Frontend Developer",
        location: "Remote",
        period: "2021 – 2023",
        bullets: [
          "Developed responsive onboarding pages in React and Tailwind CSS.",
          "Improved Lighthouse accessibility score from 74 to 96 by resolving keyboard focus and contrast issues.",
        ],
      },
    ],
    education: [
      {
        id: "edu1",
        institution: "University of California, Davis",
        degree: "B.S. in Computer Science",
        period: "2017 – 2021",
        details: "Coursework: Data Structures, Databases, Software Engineering",
      },
    ],
    projects: [
      {
        id: "proj1",
        name: "PulseMetrics Telemetry",
        techStack: "TypeScript, React, PostgreSQL",
        description: "Open-source dashboard visualizing API latency percentiles and webhook health checks.",
      },
    ],
  },
];

export const DEMO_NOTIFICATIONS: NotificationItem[] = [
  {
    id: "not_1",
    title: "Demo Mode Active",
    description: "You are exploring illustrative sample career data. Upload your own resume anytime to run a personalized analysis.",
    category: "system",
    isRead: false,
    createdAt: new Date(Date.now() - 3600000 * 2).toISOString(),
    actionUrl: "/dashboard/analyzer",
  },
  {
    id: "not_2",
    title: "ATS Score Improved +13 pts (Sample)",
    description: "Sample resume improved from 71 to 84 after adding quantified performance metrics.",
    category: "analysis",
    isRead: false,
    createdAt: new Date(Date.now() - 86400000).toISOString(),
    actionUrl: "/dashboard/analytics",
  },
];

export const DEMO_ACTIVITIES: ActivityItem[] = [
  {
    id: "act_1",
    title: "Analyzed Aarav_Mehta_SWE_Sample.pdf",
    detail: "ATS Score 84/100 • Senior Frontend Engineer",
    timestamp: new Date(Date.now() - 86400000 * 2).toISOString(),
    type: "analysis",
  },
  {
    id: "act_2",
    title: "Matched against Linear — Product Frontend Engineer",
    detail: "Estimated 81% compatibility",
    timestamp: new Date(Date.now() - 86400000).toISOString(),
    type: "match",
  },
  {
    id: "act_3",
    title: "Completed 2 Software Developer roadmap milestones",
    detail: "50% track progress reached",
    timestamp: new Date(Date.now() - 86400000 * 3).toISOString(),
    type: "roadmap",
  },
];
