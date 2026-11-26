import React, { useState } from "react";
import { AlertCircle, CheckCircle2, Info, Sparkles, Target } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useCareerData } from "@/context/CareerDataContext";
import { useToast } from "@/context/ToastContext";
import { matchJobApi } from "@/lib/api";
import { SAMPLE_RESUME_TEXT } from "@/data/demoData";
import { Badge } from "@/components/ui/Badge";
import { CircularGauge, MagneticButton } from "@/components/motion/MotionPrimitives";
import { formatShortDate } from "@/lib/utils";
import type { JobMatchResult } from "@/types/career";

const SAMPLE_JD = `We are looking for a Product Frontend Engineer to build fast, accessible web interfaces in TypeScript and React.
Requirements:
- 3+ years of experience with TypeScript, React, Next.js, and modern CSS/Tailwind CSS.
- Experience with Design Systems, REST APIs, GraphQL, and automated testing (Jest, Playwright).
- Track record of improving web performance, Core Web Vitals, and WCAG accessibility.`;

export function JobMatcherPage() {
  const { latestResumeText, jobMatches, addJobMatch } = useCareerData();
  const { toast } = useToast();

  const [companyName, setCompanyName] = useState("Acme Cloud");
  const [roleTitle, setRoleTitle] = useState("Product Frontend Engineer");
  const [jobDescription, setJobDescription] = useState(SAMPLE_JD);
  const [resumeText, setResumeText] = useState(latestResumeText || SAMPLE_RESUME_TEXT);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeMatch, setActiveMatch] = useState<JobMatchResult | null>(jobMatches[0] || null);

  const handleCompare = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (jobDescription.trim().length < 40 || resumeText.trim().length < 40) {
      setError("Please ensure both your resume text and the job description have at least 40 characters.");
      return;
    }

    setLoading(true);
    try {
      const res = await matchJobApi({
        resumeText,
        companyName: companyName.trim(),
        roleTitle: roleTitle.trim(),
        jobDescription: jobDescription.trim(),
      });
      addJobMatch(res);
      setActiveMatch(res);
      toast({
        title: `Estimated Match: ${res.matchPercentage}%`,
        description: `${res.roleTitle} at ${res.companyName}`,
        variant: "success",
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Comparison failed.";
      setError(msg);
      toast({ title: "Comparison failed", description: msg, variant: "error" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">Job Matcher</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Compare your resume against any job description to inspect keyword alignment and experience fit.
          </p>
        </div>

        {jobMatches.length > 0 && (
          <select
            aria-label="Select previous job match"
            value={activeMatch?.id || ""}
            onChange={(e) => {
              const found = jobMatches.find((m) => m.id === e.target.value);
              if (found) setActiveMatch(found);
            }}
            className="rounded-xl border border-border bg-background/80 px-3 py-2 text-xs font-medium text-foreground"
          >
            {jobMatches.map((m) => (
              <option key={m.id} value={m.id}>
                {m.companyName} — {m.matchPercentage}% ({formatShortDate(m.createdAt)})
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Clear Disclaimer Banner */}
      <div className="glass-panel flex items-start gap-3 border-sky-400/25 bg-sky-500/10 p-4 text-xs text-sky-200">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />
        <p>
          <strong>Important Estimate Notice:</strong> Match scores are transparent estimates calculated from keyword overlap and skill compatibility. They do not represent actual employer ATS screening results.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <form onSubmit={handleCompare} className="glass-card space-y-4 p-6 lg:col-span-5">
          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 p-3 text-xs text-rose-300">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="jm-company" className="mb-1.5 block text-xs font-medium text-muted-foreground">
                Company Name
              </label>
              <input
                id="jm-company"
                type="text"
                required
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                className="w-full rounded-xl border border-border bg-white/[0.04] px-3 py-2 text-sm text-foreground focus:border-indigo-400 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="jm-role" className="mb-1.5 block text-xs font-medium text-muted-foreground">
                Target Role
              </label>
              <input
                id="jm-role"
                type="text"
                required
                value={roleTitle}
                onChange={(e) => setRoleTitle(e.target.value)}
                className="w-full rounded-xl border border-border bg-white/[0.04] px-3 py-2 text-sm text-foreground focus:border-indigo-400 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="jm-jd" className="mb-1.5 block text-xs font-medium text-muted-foreground">
              Paste Job Description
            </label>
            <textarea
              id="jm-jd"
              rows={7}
              required
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              placeholder="Paste the full job responsibilities and requirements..."
              className="w-full rounded-xl border border-border bg-white/[0.03] p-3 text-xs leading-relaxed text-foreground focus:border-indigo-400 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="jm-resume" className="mb-1.5 block text-xs font-medium text-muted-foreground">
              Resume Text Used for Comparison
            </label>
            <textarea
              id="jm-resume"
              rows={5}
              required
              value={resumeText}
              onChange={(e) => setResumeText(e.target.value)}
              className="w-full rounded-xl border border-border bg-white/[0.03] p-3 font-mono text-xs text-foreground focus:border-indigo-400 focus:outline-none"
            />
          </div>

          <MagneticButton type="submit" disabled={loading} className="w-full justify-center py-3">
            <Target className="h-4 w-4" />
            {loading ? "Comparing Resume & JD..." : "Calculate Estimated Match"}
          </MagneticButton>
        </form>

        <div className="space-y-5 lg:col-span-7">
          {activeMatch && (
            <>
              <div className="glass-card p-6">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <Badge variant={activeMatch.mode === "ai" ? "emerald" : "sky"}>
                    {activeMatch.modeLabel}
                  </Badge>
                  <span className="text-xs text-muted-foreground">{formatShortDate(activeMatch.createdAt)}</span>
                </div>

                <div className="flex flex-col items-center gap-6 sm:flex-row">
                  <CircularGauge score={activeMatch.matchPercentage} label="Est. Match" />
                  <div className="flex-1 space-y-2 text-center sm:text-left">
                    <h2 className="text-lg font-bold text-foreground">
                      {activeMatch.roleTitle} at {activeMatch.companyName}
                    </h2>
                    <p className="text-xs leading-relaxed text-foreground/90">
                      {activeMatch.skillsCompatibilitySummary}
                    </p>
                    <p className="text-[11px] text-muted-foreground">{activeMatch.disclaimer}</p>
                  </div>
                </div>
              </div>

              <div className="glass-card p-6">
                <h3 className="mb-3 text-sm font-semibold text-foreground">
                  Candidate Alignment vs. Role Benchmark
                </h3>
                <div className="h-60 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={activeMatch.comparisonChart}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                      <XAxis dataKey="dimension" tick={{ fill: "#94a3b8", fontSize: 11 }} />
                      <YAxis domain={[0, 100]} tick={{ fill: "#94a3b8", fontSize: 11 }} />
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
                      <Bar dataKey="candidateScore" name="Your Resume" fill="#38bdf8" radius={[6, 6, 0, 0]} />
                      <Bar dataKey="roleBenchmark" name="Role Benchmark" fill="#6366f1" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="glass-card p-5">
                  <h4 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-emerald-400">
                    Matched Keywords
                  </h4>
                  <div className="flex flex-wrap gap-1.5">
                    {activeMatch.matchedKeywords.length > 0 ? (
                      activeMatch.matchedKeywords.map((k) => (
                        <Badge key={k} variant="emerald">
                          <CheckCircle2 className="h-3 w-3" />
                          {k}
                        </Badge>
                      ))
                    ) : (
                      <span className="text-xs text-muted-foreground">No direct keyword overlap found.</span>
                    )}
                  </div>
                </div>

                <div className="glass-card p-5">
                  <h4 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-amber-400">
                    Missing Keywords
                  </h4>
                  <div className="flex flex-wrap gap-1.5">
                    {activeMatch.missingKeywords.length > 0 ? (
                      activeMatch.missingKeywords.map((k) => (
                        <Badge key={k} variant="amber">
                          {k}
                        </Badge>
                      ))
                    ) : (
                      <span className="text-xs text-muted-foreground">All key terms covered!</span>
                    )}
                  </div>
                </div>
              </div>

              <div className="glass-card grid gap-4 p-5 sm:grid-cols-2">
                <div>
                  <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-indigo-400">
                    Relevant Experience Highlights
                  </h4>
                  <ul className="space-y-2 text-xs text-muted-foreground">
                    {activeMatch.relevantExperienceHighlights.map((h, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-indigo-400" />
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-sky-400">
                    Personalized Recommendations
                  </h4>
                  <ul className="space-y-2 text-xs text-muted-foreground">
                    {activeMatch.recommendations.map((r, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-400" />
                        <span>{r}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
