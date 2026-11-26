import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import {
  CAREER_TRACKS,
  DEMO_ACTIVITIES,
  DEMO_ANALYSES,
  DEMO_APPLICATIONS,
  DEMO_JOB_MATCHES,
  DEMO_NOTIFICATIONS,
  DEMO_RESUME_VERSIONS,
  DEMO_SKILL_GAP,
  SAMPLE_RESUME_TEXT,
} from "@/data/demoData";
import { useAuth } from "@/context/AuthContext";
import { fetchApiHealth } from "@/lib/api";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import { createId } from "@/lib/utils";
import type {
  ActivityItem,
  ApplicationStatus,
  CareerTrack,
  InterviewQuestion,
  InterviewSession,
  JobApplication,
  JobMatchResult,
  NotificationItem,
  ResumeAnalysisResult,
  ResumeBuilderData,
  SkillEntry,
  SkillGapResult,
} from "@/types/career";

interface PersistedState {
  analyses: ResumeAnalysisResult[];
  latestResumeText: string;
  latestResumeFileName: string;
  jobMatches: JobMatchResult[];
  skillGap: SkillGapResult;
  resumeVersions: ResumeBuilderData[];
  interviewSession: InterviewSession | null;
  tracks: CareerTrack[];
  selectedTrackId: string;
  applications: JobApplication[];
  notifications: NotificationItem[];
  activities: ActivityItem[];
}

interface CareerDataContextValue extends PersistedState {
  theme: "dark" | "light";
  toggleTheme: () => void;
  aiHealth: { aiConfigured: boolean; model: string };
  addAnalysis: (item: ResumeAnalysisResult, resumeText?: string) => void;
  toggleAnalysisPublic: (id: string) => void;
  getAnalysisByShareOrId: (idOrSlug: string) => ResumeAnalysisResult | undefined;
  addJobMatch: (item: JobMatchResult) => void;
  setSkillGap: (data: SkillGapResult) => void;
  updateSkillEntry: (id: string, patch: Partial<SkillEntry>) => void;
  saveResumeVersion: (doc: ResumeBuilderData) => void;
  deleteResumeVersion: (id: string) => void;
  setInterviewSession: (session: InterviewSession) => void;
  updateInterviewQuestion: (questionId: string, patch: Partial<InterviewQuestion>) => void;
  selectTrack: (trackId: string) => void;
  toggleMilestone: (trackId: string, milestoneId: string) => void;
  addApplication: (app: Omit<JobApplication, "id" | "updatedAt">) => void;
  updateApplicationStatus: (id: string, status: ApplicationStatus) => void;
  updateApplication: (id: string, patch: Partial<JobApplication>) => void;
  deleteApplication: (id: string) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  resetDemoData: () => void;
}

const THEME_KEY = "careerlens_theme_v1";

function createInitialState(): PersistedState {
  return {
    analyses: DEMO_ANALYSES,
    latestResumeText: SAMPLE_RESUME_TEXT,
    latestResumeFileName: "Aarav_Mehta_SWE_Sample.pdf",
    jobMatches: DEMO_JOB_MATCHES,
    skillGap: DEMO_SKILL_GAP,
    resumeVersions: DEMO_RESUME_VERSIONS,
    interviewSession: null,
    tracks: CAREER_TRACKS,
    selectedTrackId: CAREER_TRACKS[0].id,
    applications: DEMO_APPLICATIONS,
    notifications: DEMO_NOTIFICATIONS,
    activities: DEMO_ACTIVITIES,
  };
}

const CareerDataContext = createContext<CareerDataContextValue | null>(null);

export function CareerDataProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const storageKey = `careerlens_data_${user?.id || "guest"}_v1`;

  const [theme, setTheme] = useState<"dark" | "light">(() => {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      return saved === "light" ? "light" : "dark";
    } catch {
      return "dark";
    }
  });

  const [aiHealth, setAiHealth] = useState({ aiConfigured: false, model: "demo-local-heuristic" });
  const [state, setState] = useState<PersistedState>(() => createInitialState());

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
      root.classList.remove("light");
    } else {
      root.classList.remove("dark");
      root.classList.add("light");
    }
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    fetchApiHealth().then(setAiHealth).catch(() => {});
  }, []);

  // Load persisted data for current user
  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        setState({ ...createInitialState(), ...(JSON.parse(raw) as Partial<PersistedState>) });
      } else {
        setState(createInitialState());
      }
    } catch {
      setState(createInitialState());
    }
  }, [storageKey]);

  // Persist on state changes
  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(state));
    } catch {
      // ignore quota errors
    }
  }, [state, storageKey]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  }, []);

  const pushActivity = useCallback((item: Omit<ActivityItem, "id" | "timestamp">) => {
    setState((prev) => ({
      ...prev,
      activities: [
        { ...item, id: createId("act"), timestamp: new Date().toISOString() },
        ...prev.activities,
      ].slice(0, 20),
    }));
  }, []);

  const pushNotification = useCallback((item: Omit<NotificationItem, "id" | "createdAt" | "isRead">) => {
    setState((prev) => ({
      ...prev,
      notifications: [
        { ...item, id: createId("not"), createdAt: new Date().toISOString(), isRead: false },
        ...prev.notifications,
      ].slice(0, 20),
    }));
  }, []);

  const addAnalysis = useCallback(
    (item: ResumeAnalysisResult, resumeText?: string) => {
      setState((prev) => ({
        ...prev,
        analyses: [item, ...prev.analyses],
        latestResumeText: resumeText || prev.latestResumeText,
        latestResumeFileName: item.fileName,
      }));
      pushActivity({
        title: `Analyzed ${item.fileName}`,
        detail: `ATS Score ${item.atsScore}/100 • ${item.targetRole}`,
        type: "analysis",
      });
      pushNotification({
        title: `Resume Analysis Complete (${item.atsScore}/100)`,
        description: `${item.fileName} evaluated for ${item.targetRole}.`,
        category: "analysis",
        actionUrl: "/dashboard/analyzer",
      });

      if (isSupabaseConfigured() && supabase && user && !user.isDemoUser) {
        supabase
          .from("resume_analyses")
          .insert({
            user_id: user.id,
            file_name: item.fileName,
            target_role: item.targetRole,
            target_industry: item.targetIndustry,
            experience_level: item.experienceLevel,
            job_description: item.jobDescription || "",
            ats_score: item.atsScore,
            analysis_mode: item.mode,
            result_payload: item,
            is_public: item.isPublic,
            share_slug: item.shareSlug,
          })
          .then(() => {});
      }
    },
    [pushActivity, pushNotification, user]
  );

  const toggleAnalysisPublic = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      analyses: prev.analyses.map((a) => (a.id === id ? { ...a, isPublic: !a.isPublic } : a)),
    }));
  }, []);

  const getAnalysisByShareOrId = useCallback(
    (idOrSlug: string) => {
      const fromState = state.analyses.find((a) => a.id === idOrSlug || a.shareSlug === idOrSlug);
      if (fromState) return fromState;
      return DEMO_ANALYSES.find((a) => a.id === idOrSlug || a.shareSlug === idOrSlug);
    },
    [state.analyses]
  );

  const addJobMatch = useCallback(
    (item: JobMatchResult) => {
      setState((prev) => ({
        ...prev,
        jobMatches: [item, ...prev.jobMatches],
      }));
      pushActivity({
        title: `Matched ${item.companyName} — ${item.roleTitle}`,
        detail: `Estimated ${item.matchPercentage}% compatibility`,
        type: "match",
      });
      pushNotification({
        title: `Job Match Ready: ${item.matchPercentage}%`,
        description: `${item.roleTitle} at ${item.companyName}`,
        category: "match",
        actionUrl: "/dashboard/job-matcher",
      });
    },
    [pushActivity, pushNotification]
  );

  const setSkillGap = useCallback(
    (data: SkillGapResult) => {
      setState((prev) => ({ ...prev, skillGap: data }));
      pushActivity({
        title: `Updated Skill Gap Profile`,
        detail: `${data.targetRole} • Readiness ${data.readinessScore}%`,
        type: "roadmap",
      });
    },
    [pushActivity]
  );

  const updateSkillEntry = useCallback((id: string, patch: Partial<SkillEntry>) => {
    setState((prev) => ({
      ...prev,
      skillGap: {
        ...prev.skillGap,
        skills: prev.skillGap.skills.map((s) => (s.id === id ? { ...s, ...patch } : s)),
      },
    }));
  }, []);

  const saveResumeVersion = useCallback(
    (doc: ResumeBuilderData) => {
      setState((prev) => {
        const exists = prev.resumeVersions.some((v) => v.id === doc.id);
        const nextVersions = exists
          ? prev.resumeVersions.map((v) => (v.id === doc.id ? doc : v))
          : [doc, ...prev.resumeVersions];
        return { ...prev, resumeVersions: nextVersions };
      });
      pushActivity({
        title: `Saved Resume Version`,
        detail: `${doc.versionName} (${doc.template} template)`,
        type: "builder",
      });
    },
    [pushActivity]
  );

  const deleteResumeVersion = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      resumeVersions: prev.resumeVersions.filter((v) => v.id !== id),
    }));
  }, []);

  const setInterviewSession = useCallback(
    (session: InterviewSession) => {
      setState((prev) => ({ ...prev, interviewSession: session }));
      pushActivity({
        title: `Started Interview Prep`,
        detail: `${session.questions.length} tailored questions for ${session.targetRole}`,
        type: "interview",
      });
    },
    [pushActivity]
  );

  const updateInterviewQuestion = useCallback(
    (questionId: string, patch: Partial<InterviewQuestion>) => {
      setState((prev) => {
        if (!prev.interviewSession) return prev;
        return {
          ...prev,
          interviewSession: {
            ...prev.interviewSession,
            questions: prev.interviewSession.questions.map((q) =>
              q.id === questionId ? { ...q, ...patch } : q
            ),
          },
        };
      });
    },
    []
  );

  const selectTrack = useCallback((trackId: string) => {
    setState((prev) => ({ ...prev, selectedTrackId: trackId }));
  }, []);

  const toggleMilestone = useCallback(
    (trackId: string, milestoneId: string) => {
      setState((prev) => ({
        ...prev,
        tracks: prev.tracks.map((t) =>
          t.id === trackId
            ? {
                ...t,
                milestones: t.milestones.map((m) =>
                  m.id === milestoneId ? { ...m, completed: !m.completed } : m
                ),
              }
            : t
        ),
      }));
      pushActivity({
        title: "Updated Career Roadmap Milestone",
        detail: `Track: ${trackId}`,
        type: "roadmap",
      });
    },
    [pushActivity]
  );

  const addApplication = useCallback(
    (app: Omit<JobApplication, "id" | "updatedAt">) => {
      const created: JobApplication = {
        ...app,
        id: createId("app"),
        updatedAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        applications: [created, ...prev.applications],
      }));
      pushActivity({
        title: `Added Application: ${app.companyName}`,
        detail: `${app.roleTitle} (${app.status})`,
        type: "application",
      });
    },
    [pushActivity]
  );

  const updateApplicationStatus = useCallback((id: string, status: ApplicationStatus) => {
    setState((prev) => ({
      ...prev,
      applications: prev.applications.map((a) =>
        a.id === id ? { ...a, status, updatedAt: new Date().toISOString() } : a
      ),
    }));
  }, []);

  const updateApplication = useCallback((id: string, patch: Partial<JobApplication>) => {
    setState((prev) => ({
      ...prev,
      applications: prev.applications.map((a) =>
        a.id === id ? { ...a, ...patch, updatedAt: new Date().toISOString() } : a
      ),
    }));
  }, []);

  const deleteApplication = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      applications: prev.applications.filter((a) => a.id !== id),
    }));
  }, []);

  const markNotificationRead = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, isRead: true } : n)),
    }));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, isRead: true })),
    }));
  }, []);

  const resetDemoData = useCallback(() => {
    const fresh = createInitialState();
    setState(fresh);
    try {
      localStorage.setItem(storageKey, JSON.stringify(fresh));
    } catch {
      // ignore
    }
  }, [storageKey]);

  return (
    <CareerDataContext.Provider
      value={{
        ...state,
        theme,
        toggleTheme,
        aiHealth,
        addAnalysis,
        toggleAnalysisPublic,
        getAnalysisByShareOrId,
        addJobMatch,
        setSkillGap,
        updateSkillEntry,
        saveResumeVersion,
        deleteResumeVersion,
        setInterviewSession,
        updateInterviewQuestion,
        selectTrack,
        toggleMilestone,
        addApplication,
        updateApplicationStatus,
        updateApplication,
        deleteApplication,
        markNotificationRead,
        markAllNotificationsRead,
        resetDemoData,
      }}
    >
      {children}
    </CareerDataContext.Provider>
  );
}

export function useCareerData() {
  const ctx = useContext(CareerDataContext);
  if (!ctx) throw new Error("useCareerData must be used within CareerDataProvider");
  return ctx;
}
