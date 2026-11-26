import { useMemo } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Award,
  Briefcase,
  CheckCircle2,
  Clock,
  FileSearch,
  Layers,
  Sparkles,
  Target,
  TrendingUp,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useAuth } from "@/context/AuthContext";
import { useCareerData } from "@/context/CareerDataContext";
import { Badge } from "@/components/ui/Badge";
import { AnimatedCounter, AnimatedProgressBar, TiltCard } from "@/components/motion/MotionPrimitives";
import { formatRelativeTime, formatShortDate } from "@/lib/utils";

const PIE_COLORS = ["#6366f1", "#38bdf8", "#a855f7", "#34d399"];

export function OverviewPage() {
  const { user, updateProfile } = useAuth();
  const { analyses, jobMatches, skillGap, tracks, selectedTrackId, activities } = useCareerData();

  const stats = useMemo(() => {
    const avgAts =
      analyses.length > 0
        ? Math.round(analyses.reduce((acc, a) => acc + a.atsScore, 0) / analyses.length)
        : 0;
    const avgMatch =
      jobMatches.length > 0
        ? Math.round(jobMatches.reduce((acc, m) => acc + m.matchPercentage, 0) / jobMatches.length)
        : 0;
    const uniqueSkills = new Set(analyses.flatMap((a) => a.detectedSkills)).size;
    return {
      totalAnalyses: analyses.length,
      avgAts,
      avgMatch,
      uniqueSkills,
    };
  }, [analyses, jobMatches]);

  const activeTrack = tracks.find((t) => t.id === selectedTrackId) || tracks[0];
  const completedMilestones = activeTrack.milestones.filter((m) => m.completed).length;
  const roadmapPct = Math.round((completedMilestones / Math.max(1, activeTrack.milestones.length)) * 100);

  const skillDistData = useMemo(() => {
    const latest = analyses[0];
    if (latest?.skillCategories?.length) {
      return latest.skillCategories.map((c) => ({ name: c.category, value: Math.max(1, c.detectedCount) }));
    }
    return [
      { name: "Technical", value: 6 },
      { name: "Tools", value: 3 },
      { name: "Soft Skills", value: 2 },
    ];
  }, [analyses]);

  const matchChartData = useMemo(
    () =>
      jobMatches.slice(0, 5).map((m) => ({
        name: m.companyName.replace(" (Sample Posting)", ""),
        score: m.matchPercentage,
      })),
    [jobMatches]
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
              Welcome back, {user?.fullName?.split(" ")[0] || "Explorer"}
            </h1>
            {user?.isDemoUser && <Badge variant="sky">Demo Mode (Sample Data)</Badge>}
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Target Role: <span className="font-medium text-foreground">{user?.targetRole}</span> •{" "}
            {user?.experienceLevel}
          </p>
        </div>

        <Link to="/dashboard/analyzer" className="btn-gradient">
          <FileSearch className="h-4 w-4" />
          New Resume Analysis
        </Link>
      </div>

      {/* Onboarding Helper */}
      {!user?.onboardingCompleted && (
        <div className="glass-card flex flex-wrap items-center justify-between gap-4 border-indigo-400/30 bg-indigo-500/10 p-5">
          <div className="flex items-start gap-3">
            <Sparkles className="mt-0.5 h-5 w-5 text-indigo-400" />
            <div>
              <p className="text-sm font-semibold text-foreground">Quick Start Checklist</p>
              <p className="text-xs text-muted-foreground">
                1. Upload your PDF/DOCX in Resume Analyzer • 2. Match against a job posting • 3. Customize your Career Roadmap.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => updateProfile({ onboardingCompleted: true })}
            className="rounded-xl border border-border px-3 py-1.5 text-xs font-medium hover:bg-white/5"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* KPI Grid */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: "Total Resume Analyses",
            value: stats.totalAnalyses,
            suffix: "",
            icon: FileSearch,
            accent: "text-indigo-400 bg-indigo-500/15",
            sub: "Saved reports & history",
          },
          {
            label: "Average ATS Score",
            value: stats.avgAts,
            suffix: "/100",
            icon: Award,
            accent: "text-emerald-400 bg-emerald-500/15",
            sub: "Explainable estimate",
          },
          {
            label: "Average Job Match",
            value: stats.avgMatch,
            suffix: "%",
            icon: Target,
            accent: "text-sky-400 bg-sky-500/15",
            sub: "Across matched postings",
          },
          {
            label: "Skills Identified",
            value: stats.uniqueSkills || skillGap.skills.length,
            suffix: "",
            icon: Layers,
            accent: "text-violet-400 bg-violet-500/15",
            sub: "Verified in your text",
          },
        ].map((kpi, idx) => (
          <motion.div
            key={kpi.label}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.06 }}
          >
            <TiltCard className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-muted-foreground">{kpi.label}</span>
                <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${kpi.accent}`}>
                  <kpi.icon className="h-4.5 w-4.5" />
                </div>
              </div>
              <p className="mt-3 text-3xl font-bold tracking-tight text-foreground">
                <AnimatedCounter value={kpi.value} suffix={kpi.suffix} />
              </p>
              <p className="mt-1 text-xs text-muted-foreground">{kpi.sub}</p>
            </TiltCard>
          </motion.div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="glass-card p-6 lg:col-span-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-foreground">Skill Distribution</h2>
              <p className="text-xs text-muted-foreground">Detected competency breakdown</p>
            </div>
            <Link to="/dashboard/skill-gap" className="text-xs font-medium text-indigo-400 hover:text-indigo-300">
              View Gaps →
            </Link>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={skillDistData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={52}
                  outerRadius={82}
                  paddingAngle={4}
                >
                  {skillDistData.map((_, i) => (
                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0D1224",
                    borderColor: "rgba(255,255,255,0.1)",
                    borderRadius: "12px",
                    fontSize: "12px",
                    color: "#f8fafc",
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 flex flex-wrap justify-center gap-3 text-xs">
            {skillDistData.map((d, i) => (
              <span key={d.name} className="inline-flex items-center gap-1.5 text-muted-foreground">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }}
                />
                {d.name} ({d.value})
              </span>
            ))}
          </div>
        </div>

        <div className="glass-card p-6 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-foreground">Job Match Compatibility</h2>
              <p className="text-xs text-muted-foreground">Estimated keyword & experience fit</p>
            </div>
            <Link to="/dashboard/job-matcher" className="text-xs font-medium text-indigo-400 hover:text-indigo-300">
              Compare New Role →
            </Link>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={matchChartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis dataKey="name" tick={{ fill: "#94a3b8", fontSize: 12 }} />
                <YAxis domain={[0, 100]} tick={{ fill: "#94a3b8", fontSize: 12 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0D1224",
                    borderColor: "rgba(255,255,255,0.1)",
                    borderRadius: "12px",
                    fontSize: "12px",
                    color: "#f8fafc",
                  }}
                />
                <Bar dataKey="score" name="Est. Match %" fill="#6366f1" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom Grid: Recent Analyses, Roadmap Progress, Activity & Next Actions */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Recent Analyses */}
        <div className="glass-card p-6 lg:col-span-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-foreground">Recent Resume Analyses</h2>
            <Link to="/dashboard/analyzer" className="text-xs text-indigo-400 hover:text-indigo-300">
              Analyze New
            </Link>
          </div>
          <div className="space-y-3">
            {analyses.slice(0, 4).map((item) => (
              <Link
                key={item.id}
                to="/dashboard/analyzer"
                className="glass-panel flex items-center justify-between p-3.5 transition hover:border-indigo-400/35"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-foreground">{item.fileName}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {item.targetRole} • {formatShortDate(item.createdAt)}
                  </p>
                </div>
                <Badge variant={item.atsScore >= 80 ? "emerald" : "sky"}>{item.atsScore}/100</Badge>
              </Link>
            ))}
          </div>
        </div>

        {/* Career Progress & Recommended Next Actions */}
        <div className="glass-card space-y-5 p-6 lg:col-span-4">
          <div>
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-base font-semibold text-foreground">Career Progress Tracker</h2>
              <span className="text-xs font-semibold text-indigo-400">{roadmapPct}%</span>
            </div>
            <p className="mb-3 text-xs text-muted-foreground">
              Track: <span className="font-medium text-foreground">{activeTrack.title}</span> ({completedMilestones}/
              {activeTrack.milestones.length} milestones)
            </p>
            <AnimatedProgressBar value={roadmapPct} />
            <Link
              to="/dashboard/roadmap"
              className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-indigo-400 hover:text-indigo-300"
            >
              Continue roadmap <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="border-t border-border/60 pt-4">
            <h3 className="mb-3 text-sm font-semibold text-foreground">Recommended Next Actions</h3>
            <div className="space-y-2 text-xs">
              {[
                { label: "Close top missing skill in Skill Gap Analyzer", to: "/dashboard/skill-gap", icon: TrendingUp },
                { label: "Practice 2 behavioral STAR questions", to: "/dashboard/interview", icon: CheckCircle2 },
                { label: "Update Kanban application statuses", to: "/dashboard/applications", icon: Briefcase },
              ].map((act) => (
                <Link
                  key={act.label}
                  to={act.to}
                  className="glass-panel flex items-center gap-2.5 p-2.5 text-foreground/90 transition hover:border-indigo-400/35"
                >
                  <act.icon className="h-4 w-4 shrink-0 text-indigo-400" />
                  <span className="flex-1">{act.label}</span>
                  <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
                </Link>
              ))}
            </div>
          </div>
        </div>

        {/* Recent Activity Timeline */}
        <div className="glass-card p-6 lg:col-span-3">
          <h2 className="mb-4 text-base font-semibold text-foreground">Recent Activity</h2>
          <div className="space-y-4">
            {activities.slice(0, 5).map((act) => (
              <div key={act.id} className="flex items-start gap-2.5">
                <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-indigo-400" />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-foreground">{act.title}</p>
                  <p className="text-[11px] text-muted-foreground">{act.detail}</p>
                  <p className="mt-0.5 text-[10px] text-muted-foreground/75">
                    {formatRelativeTime(act.timestamp)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
