import { useMemo, useState } from "react";
import { Layers, Sparkles } from "lucide-react";
import {
  Legend,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import { useCareerData } from "@/context/CareerDataContext";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { analyzeSkillGapApi } from "@/lib/api";
import { Badge } from "@/components/ui/Badge";
import { AnimatedProgressBar, MagneticButton } from "@/components/motion/MotionPrimitives";
import type { SkillLevel } from "@/types/career";

export function SkillGapPage() {
  const { user } = useAuth();
  const { skillGap, setSkillGap, updateSkillEntry, latestResumeText } = useCareerData();
  const { toast } = useToast();

  const [targetRole, setTargetRole] = useState(skillGap.targetRole || user?.targetRole || "Senior Frontend Engineer");
  const [filterCategory, setFilterCategory] = useState<"All" | "Technical" | "Soft">("All");
  const [filterStatus, setFilterStatus] = useState<"All" | "Current" | "Missing">("All");
  const [loading, setLoading] = useState(false);

  const filteredSkills = useMemo(() => {
    return skillGap.skills.filter((s) => {
      if (filterCategory !== "All" && s.category !== filterCategory) return false;
      if (filterStatus !== "All" && s.status !== filterStatus) return false;
      return true;
    });
  }, [skillGap.skills, filterCategory, filterStatus]);

  const handleRefreshGap = async () => {
    if (!targetRole.trim()) return;
    setLoading(true);
    try {
      const res = await analyzeSkillGapApi({
        resumeText: latestResumeText,
        targetRole: targetRole.trim(),
        experienceLevel: user?.experienceLevel || "Mid-Level (3-5 yrs)",
      });
      setSkillGap(res);
      toast({ title: "Skill gap map updated", description: res.modeLabel, variant: "success" });
    } catch (err) {
      toast({
        title: "Update failed",
        description: err instanceof Error ? err.message : "Could not refresh skill gaps.",
        variant: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  const cycleLevel = (id: string, current: SkillLevel) => {
    const order: SkillLevel[] = ["Beginner", "Intermediate", "Advanced"];
    const next = order[(order.indexOf(current) + 1) % order.length];
    const progress = next === "Beginner" ? 30 : next === "Intermediate" ? 68 : 95;
    updateSkillEntry(id, {
      level: next,
      progress,
      status: next === "Beginner" ? "Missing" : "Current",
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">Skill Gap Analyzer</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Compare your current technical and soft skills against your target role benchmark.
          </p>
        </div>
        <Badge variant={skillGap.mode === "ai" ? "emerald" : "sky"}>{skillGap.modeLabel}</Badge>
      </div>

      {/* Target Role Bar */}
      <div className="glass-card flex flex-wrap items-end gap-4 p-5">
        <div className="min-w-[220px] flex-1">
          <label htmlFor="sg-role" className="mb-1.5 block text-xs font-medium text-muted-foreground">
            Target Role for Skill Mapping
          </label>
          <input
            id="sg-role"
            type="text"
            value={targetRole}
            onChange={(e) => setTargetRole(e.target.value)}
            className="w-full rounded-xl border border-border bg-white/[0.04] px-3.5 py-2 text-sm text-foreground focus:border-indigo-400 focus:outline-none"
          />
        </div>
        <MagneticButton onClick={handleRefreshGap} disabled={loading}>
          <Sparkles className="h-4 w-4" />
          {loading ? "Mapping Skills..." : "Analyze Skill Gaps"}
        </MagneticButton>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Interactive Radar Chart */}
        <div className="glass-card p-6 lg:col-span-5">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-base font-semibold">Competency Radar</h2>
            <Badge variant="indigo">Readiness: {skillGap.readinessScore}%</Badge>
          </div>
          <p className="mb-4 text-xs text-muted-foreground">Current proficiency vs. role target</p>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={skillGap.radarData}>
                <PolarGrid stroke="rgba(148,163,184,0.22)" />
                <PolarAngleAxis dataKey="subject" tick={{ fill: "#94a3b8", fontSize: 11 }} />
                <PolarRadiusAxis domain={[0, 100]} tick={{ fill: "#64748b", fontSize: 10 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0D1224",
                    borderColor: "rgba(255,255,255,0.1)",
                    borderRadius: "12px",
                    fontSize: "12px",
                    color: "#f8fafc",
                  }}
                />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
                <Radar name="Current" dataKey="current" stroke="#38bdf8" fill="#38bdf8" fillOpacity={0.35} />
                <Radar name="Target" dataKey="target" stroke="#818cf8" fill="#818cf8" fillOpacity={0.2} />
              </RadarChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-4 border-t border-border/60 pt-4">
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-indigo-400">
              Personalized Learning Suggestions
            </h3>
            <ul className="space-y-2 text-xs text-muted-foreground">
              {skillGap.learningSuggestions.map((s, idx) => (
                <li key={idx} className="glass-panel p-2.5">
                  {s}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Skill Progress Tracker */}
        <div className="glass-card p-6 lg:col-span-7">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Layers className="h-4.5 w-4.5 text-indigo-400" />
              <h2 className="text-base font-semibold">Skill Inventory & Progress Tracker</h2>
            </div>

            <div className="flex flex-wrap gap-2 text-xs">
              {(["All", "Technical", "Soft"] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setFilterCategory(cat)}
                  className={`rounded-lg px-2.5 py-1 font-medium transition ${
                    filterCategory === cat
                      ? "bg-indigo-500 text-white"
                      : "border border-border text-muted-foreground"
                  }`}
                >
                  {cat}
                </button>
              ))}
              {(["All", "Current", "Missing"] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setFilterStatus(st)}
                  className={`rounded-lg px-2.5 py-1 font-medium transition ${
                    filterStatus === st
                      ? "bg-sky-500 text-white"
                      : "border border-border text-muted-foreground"
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          <p className="mb-4 text-xs text-muted-foreground">
            Click a skill’s level badge to update your proficiency as you learn.
          </p>

          <div className="space-y-3">
            {filteredSkills.map((skill) => (
              <div key={skill.id} className="glass-panel p-4">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-foreground">{skill.name}</span>
                    <Badge variant={skill.category === "Technical" ? "indigo" : "sky"}>
                      {skill.category}
                    </Badge>
                    <Badge variant={skill.status === "Current" ? "emerald" : "amber"}>
                      {skill.status}
                    </Badge>
                  </div>

                  <button
                    type="button"
                    onClick={() => cycleLevel(skill.id, skill.level)}
                    title="Click to cycle Beginner / Intermediate / Advanced"
                    className="rounded-lg border border-border bg-white/[0.04] px-2.5 py-1 text-xs font-semibold text-foreground transition hover:border-indigo-400"
                  >
                    {skill.level} → Target: {skill.targetLevel}
                  </button>
                </div>

                <AnimatedProgressBar value={skill.progress} />

                <p className="mt-2 text-xs text-muted-foreground">
                  <span className="font-medium text-foreground/80">Recommended topic:</span>{" "}
                  {skill.learningTopic}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
