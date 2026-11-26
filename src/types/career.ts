export type AnalysisMode = "ai" | "demo";

export type ExperienceLevel =
  | "Student / Fresher"
  | "Junior (1-2 yrs)"
  | "Mid-Level (3-5 yrs)"
  | "Senior (6+ yrs)"
  | "Lead / Principal";

export type ApplicationStatus =
  | "Wishlist"
  | "Applied"
  | "Assessment"
  | "Interview"
  | "Offer"
  | "Rejected";

export type ResumeTemplateId = "minimal" | "modern" | "corporate" | "student";

export interface CategoryScore {
  category: string;
  score: number;
  maxScore: number;
  summary: string;
}

export interface QualitySectionFeedback {
  section:
    | "Formatting"
    | "Content Quality"
    | "Professional Summary"
    | "Skills Section"
    | "Experience Section"
    | "Education Section"
    | "Keyword Relevance";
  status: "Strong" | "Needs Polish" | "Attention";
  score: number;
  feedback: string;
}

export interface SkillCategoryMetric {
  category: string;
  detectedCount: number;
  targetCount: number;
}

export interface BulletImprovement {
  original: string;
  improved: string;
  rationale: string;
}

export interface ResumeAnalysisResult {
  id: string;
  createdAt: string;
  fileName: string;
  targetRole: string;
  targetIndustry: string;
  experienceLevel: string;
  jobDescription?: string;
  resumeExcerpt: string;
  mode: AnalysisMode;
  modeLabel: string;
  isPublic: boolean;
  shareSlug?: string;
  atsScore: number;
  scoreExplanation: string;
  categoryScores: CategoryScore[];
  qualityFeedback: QualitySectionFeedback[];
  detectedSkills: string[];
  matchingSkills: string[];
  missingSkills: string[];
  recommendedSkills: string[];
  skillCategories: SkillCategoryMetric[];
  bulletImprovements: BulletImprovement[];
  improvedSummary: string;
  actionableRecommendations: string[];
  keywordSuggestions: string[];
}

export interface JobMatchCategory {
  dimension: string;
  candidateScore: number;
  roleBenchmark: number;
}

export interface JobMatchResult {
  id: string;
  createdAt: string;
  companyName: string;
  roleTitle: string;
  jobDescription: string;
  matchPercentage: number;
  mode: AnalysisMode;
  modeLabel: string;
  disclaimer: string;
  matchedKeywords: string[];
  missingKeywords: string[];
  relevantExperienceHighlights: string[];
  skillsCompatibilitySummary: string;
  recommendations: string[];
  comparisonChart: JobMatchCategory[];
}

export type SkillLevel = "Beginner" | "Intermediate" | "Advanced";

export interface SkillEntry {
  id: string;
  name: string;
  category: "Technical" | "Soft";
  status: "Current" | "Missing";
  level: SkillLevel;
  targetLevel: SkillLevel;
  progress: number;
  learningTopic: string;
}

export interface SkillGapResult {
  targetRole: string;
  mode: AnalysisMode;
  modeLabel: string;
  readinessScore: number;
  skills: SkillEntry[];
  radarData: {
    subject: string;
    current: number;
    target: number;
  }[];
  learningSuggestions: string[];
}

export interface ResumeExperienceItem {
  id: string;
  company: string;
  role: string;
  location: string;
  period: string;
  bullets: string[];
}

export interface ResumeEducationItem {
  id: string;
  institution: string;
  degree: string;
  period: string;
  details: string;
}

export interface ResumeProjectItem {
  id: string;
  name: string;
  techStack: string;
  description: string;
}

export interface ResumeBuilderData {
  id: string;
  versionName: string;
  updatedAt: string;
  template: ResumeTemplateId;
  fullName: string;
  headline: string;
  email: string;
  phone: string;
  location: string;
  website: string;
  summary: string;
  skills: string[];
  experience: ResumeExperienceItem[];
  education: ResumeEducationItem[];
  projects: ResumeProjectItem[];
}

export type InterviewCategory = "Technical" | "HR" | "Behavioral" | "Situational";

export interface InterviewQuestion {
  id: string;
  category: InterviewCategory;
  question: string;
  whyAsked: string;
  answerFramework: string[];
  userAnswer: string;
  feedback?: {
    clarityScore: number;
    strengths: string[];
    improvements: string[];
    suggestedOutline: string;
    modeLabel: string;
  };
}

export interface InterviewSession {
  id: string;
  createdAt: string;
  targetRole: string;
  experienceLevel: string;
  mode: AnalysisMode;
  modeLabel: string;
  questions: InterviewQuestion[];
}

export interface RoadmapMilestone {
  id: string;
  weekLabel: string;
  title: string;
  skillsCovered: string[];
  weeklyGoal: string;
  deliverable: string;
  completed: boolean;
}

export interface CareerTrack {
  id: string;
  title: string;
  tagline: string;
  currentLevel: SkillLevel;
  targetRole: string;
  estimatedWeeks: number;
  skillsToLearn: string[];
  milestones: RoadmapMilestone[];
}

export interface JobApplication {
  id: string;
  companyName: string;
  roleTitle: string;
  status: ApplicationStatus;
  appliedDate: string;
  jobLink: string;
  notes: string;
  location: string;
  salaryRange: string;
  updatedAt: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  description: string;
  category: "analysis" | "match" | "roadmap" | "interview" | "system";
  isRead: boolean;
  createdAt: string;
  actionUrl?: string;
}

export interface ActivityItem {
  id: string;
  title: string;
  detail: string;
  timestamp: string;
  type: "analysis" | "match" | "builder" | "interview" | "roadmap" | "application";
}

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  targetRole: string;
  targetIndustry: string;
  experienceLevel: ExperienceLevel;
  isDemoUser: boolean;
  publicShareDefault: boolean;
  onboardingCompleted: boolean;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
  modeLabel?: string;
  source?: "text" | "voice";
}

export interface MentorConversation {
  id: string;
  title: string;
  updatedAt: string;
  messages: ChatMessage[];
}

export interface MentorPersonalContextPayload {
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

export interface ElevenLabsVoiceOption {
  voice_id: string;
  name: string;
  category?: string;
  labels?: Record<string, string>;
  preview_url?: string;
}

export interface VoiceStatusResponse {
  geminiConfigured: boolean;
  elevenLabsConfigured: boolean;
  elevenLabsAgentConfigured: boolean;
  modeLabel: string;
}

export type VoiceOrbState = "idle" | "listening" | "thinking" | "speaking" | "error";

export interface VoiceSettingsState {
  voiceEnabled: boolean;
  selectedVoiceId: string;
  selectedVoiceName: string;
  speechSpeed: number;
  useBrowserDemoFallback: boolean;
}
