import { useMemo } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useCareerData } from "@/context/CareerDataContext";
import { Badge } from "@/components/ui/Badge";
import { AnimatedProgressBar } from "@/components/motion/MotionPrimitives";
import { formatShortDate } from "@/lib/utils";
import type { ApplicationStatus } from "@/types/career";

const STATUS_ORDER: ApplicationStatus[] = [
  "Wishlist",
  "Applied",
  "Assessment",
  "Interview",
  "Offer",
  "Rejected",
];

const COLORS = ["#6366f1", "#38bdf8", "#a855f7", "#34d399", "#fbbf24", "#f43f5e"];

const tooltipStyle = {
  backgroundColor: "#0D1224",
  borderColor: "rgba(255,255,255,0.12)",
  borderRadius: "12px",
  fontSize: "12px",
  color: "#f8fafc",
};

export function AnalyticsPage() {
  const { analyses, jobMatches, applications, tracks, skillGap } = useCareerData();

  const atsHistory = useMemo(() => {
    return [...analyses]
      .reverse()
      .map((a, idx) => ({
        name: `Run ${idx + 1}`,
        date: formatShortDate(a.createdAt),
        atsScore: a.atsScore,
        keywords: a.matchingSkills.length,
      }));
  }, [analyses]);

  const matchHistory = useMemo(() => {
    return [...jobMatches]
      .reverse()
      .map((m) => ({
        role: `${m.companyName.split(" ")[0]} (${m.roleTitle.slice(0, 12)})`,
        match: m.matchPercentage,
      }));
  }, [jobMatches]);

  const appStatusData = useMemo(() => {
    return STATUS_ORDER.map((status) => ({
      status,
      count: applications.filter((a) => a.status === status).length,
    }));
  }, [applications]);

  const skillDist = useMemo(() => {
    const tech = skillGap.skills.filter((s) => s.category === "Technical").length;
    const soft = skillGap.skills.filter((s) => s.category === "Soft").length;
    const current = skillGap.skills.filter((s) => s.status === "Current").length;
    const missing = skillGap.skills.filter((s) => s.status === "Missing").length;
    return [
      { name: "Technical Skills", value: tech },
      { name: "Soft Skills", value: soft },
      { name: "Current Verified", value: current },
      { name: "Identified Gaps", value: missing },
    ];
  }, [skillGap]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">Career Analytics</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Track ATS trajectory, job match scores, skill readiness, and application funnel health.
          </p>
        </div>
        <Badge variant="indigo">Live Workspace Metrics</Badge>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* 1. ATS Score History */}
        <div className="glass-card p-6">
          <h2 className="mb-1 text-base font-semibold">ATS Score History</h2>
          <p className="mb-4 text-xs text-muted-foreground">Score progression across saved resume iterations</p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={atsHistory}>
                <defs>
                  <linearGradient id="atsGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis dataKey="date" tick={{ fill: "#94a3b8", fontSize: 11 }} />
                <YAxis domain={[0, 100]} tick={{ fill: "#94a3b8", fontSize: 11 }} />
                <Tooltip contentStyle={tooltipStyle} />
                <Area type="monotone" dataKey="atsScore" name="ATS Score" stroke="#818cf8" fill="url(#atsGrad)" strokeWidth={2.5} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 2. Job Match Score History */}
        <div className="glass-card p-6">
          <h2 className="mb-1 text-base font-semibold">Job Match Score History</h2>
          <p className="mb-4 text-xs text-muted-foreground">Estimated compatibility across target postings</p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={matchHistory}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis dataKey="role" tick={{ fill: "#94a3b8", fontSize: 11 }} />
                <YAxis domain={[0, 100]} tick={{ fill: "#94a3b8", fontSize: 11 }} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="match" name="Est. Match %" fill="#38bdf8" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 3. Resume Improvement Over Time */}
        <div className="glass-card p-6">
          <h2 className="mb-1 text-base font-semibold">Resume Improvement Over Time</h2>
          <p className="mb-4 text-xs text-muted-foreground">Matched keywords alongside ATS score trend</p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={atsHistory}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis dataKey="name" tick={{ fill: "#94a3b8", fontSize: 11 }} />
                <YAxis tick={{ fill: "#94a3b8", fontSize: 11 }} />
                <Tooltip contentStyle={tooltipStyle} />
                <Line type="monotone" dataKey="atsScore" name="ATS Score" stroke="#34d399" strokeWidth={2.5} dot={{ r: 4 }} />
                <Line type="monotone" dataKey="keywords" name="Matched Keywords" stroke="#c084fc" strokeWidth={2.5} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 4. Application Status Breakdown */}
        <div className="glass-card p-6">
          <h2 className="mb-1 text-base font-semibold">Application Status Breakdown</h2>
          <p className="mb-4 text-xs text-muted-foreground">Distribution across Kanban pipeline stages</p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={appStatusData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis dataKey="status" tick={{ fill: "#94a3b8", fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fill: "#94a3b8", fontSize: 11 }} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="count" name="Applications" radius={[8, 8, 0, 0]}>
                  {appStatusData.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 5. Skills Distribution */}
        <div className="glass-card p-6">
          <h2 className="mb-1 text-base font-semibold">Skills Distribution</h2>
          <p className="mb-4 text-xs text-muted-foreground">Technical vs Soft and verified vs missing skills</p>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={skillDist} dataKey="value" nameKey="name" innerRadius={48} outerRadius={80} paddingAngle={4}>
                  {skillDist.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 6. Career Roadmap Progress */}
        <div className="glass-card p-6">
          <h2 className="mb-1 text-base font-semibold">Career Roadmap Progress</h2>
          <p className="mb-4 text-xs text-muted-foreground">Milestone completion across career tracks</p>
          <div className="space-y-4">
            {tracks.map((track) => {
              const done = track.milestones.filter((m) => m.completed).length;
              const pct = Math.round((done / Math.max(1, track.milestones.length)) * 100);
              return (
                <div key={track.id}>
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <span className="font-medium text-foreground">{track.title}</span>
                    <span className="text-muted-foreground">
                      {done}/{track.milestones.length} ({pct}%)
                    </span>
                  </div>
                  <AnimatedProgressBar value={pct} />
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
