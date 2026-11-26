import React, { useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Copy,
  Download,
  FileText,
  Globe,
  History,
  Lock,
  Sparkles,
  UploadCloud,
  X,
} from "lucide-react";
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
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { analyzeResumeApi } from "@/lib/api";
import { extractTextFromResumeFile, type ExtractedResumeFile } from "@/lib/documentParser";
import { exportAnalysisReportPdf } from "@/lib/pdfExport";
import { SAMPLE_RESUME_TEXT } from "@/data/demoData";
import { Badge } from "@/components/ui/Badge";
import { AnalysisSkeleton } from "@/components/ui/EmptyState";
import { AnimatedProgressBar, CircularGauge, MagneticButton } from "@/components/motion/MotionPrimitives";
import { formatShortDate } from "@/lib/utils";
import type { ResumeAnalysisResult } from "@/types/career";

const EXPERIENCE_LEVELS = [
  "Student / Fresher",
  "Junior (1-2 yrs)",
  "Mid-Level (3-5 yrs)",
  "Senior (6+ yrs)",
  "Lead / Principal",
];

const INDUSTRIES = [
  "Technology & SaaS",
  "FinTech & Banking",
  "AI & Data Science",
  "E-Commerce & Product",
  "Healthcare Tech",
  "Cybersecurity",
  "Consulting",
];

export function ResumeAnalyzerPage() {
  const { user } = useAuth();
  const { analyses, addAnalysis, toggleAnalysisPublic, latestResumeText, latestResumeFileName } =
    useCareerData();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [dragOver, setDragOver] = useState(false);
  const [extracting, setExtracting] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);
  const [uploadedMeta, setUploadedMeta] = useState<ExtractedResumeFile | null>(null);

  const [fileName, setFileName] = useState(latestResumeFileName || "My_Resume.pdf");
  const [resumeText, setResumeText] = useState(latestResumeText || SAMPLE_RESUME_TEXT);
  const [targetRole, setTargetRole] = useState(user?.targetRole || "Senior Frontend Engineer");
  const [targetIndustry, setTargetIndustry] = useState(user?.targetIndustry || "Technology & SaaS");
  const [experienceLevel, setExperienceLevel] = useState<string>(
    user?.experienceLevel || "Mid-Level (3-5 yrs)"
  );
  const [jobDescription, setJobDescription] = useState("");
  const [activeReport, setActiveReport] = useState<ResumeAnalysisResult | null>(analyses[0] || null);
  const [activeTab, setActiveTab] = useState<"ats" | "quality" | "skills" | "suggestions">("ats");

  const processFile = async (file: File) => {
    setFileError(null);
    setExtracting(true);
    try {
      const extracted = await extractTextFromResumeFile(file);
      setUploadedMeta(extracted);
      setFileName(extracted.fileName);
      setResumeText(extracted.text);
      toast({
        title: "Resume text extracted",
        description: `${extracted.fileName} (${extracted.text.split(/\s+/).length} words)`,
        variant: "success",
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to parse file.";
      setFileError(msg);
      toast({ title: "File validation error", description: msg, variant: "error" });
    } finally {
      setExtracting(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) processFile(file);
  };

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    setFileError(null);

    if (resumeText.trim().length < 40) {
      setFileError("Please upload a resume file or enter at least 40 characters of resume text.");
      return;
    }
    if (!targetRole.trim()) {
      setFileError("Please enter a target job title.");
      return;
    }

    setAnalyzing(true);
    try {
      const result = await analyzeResumeApi({
        resumeText,
        fileName,
        targetRole: targetRole.trim(),
        targetIndustry,
        experienceLevel,
        jobDescription: jobDescription.trim(),
      });
      addAnalysis(result, resumeText);
      setActiveReport(result);
      toast({
        title: `Analysis Complete — ${result.atsScore}/100`,
        description: result.modeLabel,
        variant: "success",
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Resume analysis failed.";
      setFileError(msg);
      toast({ title: "Analysis failed", description: msg, variant: "error" });
    } finally {
      setAnalyzing(false);
    }
  };

  const copyShareUrl = (report: ResumeAnalysisResult) => {
    const url = `${window.location.origin}/share/${report.shareSlug || report.id}`;
    navigator.clipboard?.writeText(url);
    toast({
      title: report.isPublic ? "Share link copied" : "Link copied (currently Private)",
      description: report.isPublic
        ? "Anyone with this link can view your analysis report."
        : "Toggle sharing to Public so others can open the link.",
      variant: "info",
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">AI Resume Analyzer</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Upload a PDF or DOCX resume for ATS scoring, section diagnostics, skill gap detection, and truthful bullet upgrades.
          </p>
        </div>

        {/* Version History Dropdown */}
        {analyses.length > 0 && (
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-muted-foreground" />
            <select
              aria-label="Select saved analysis history"
              value={activeReport?.id || ""}
              onChange={(e) => {
                const found = analyses.find((a) => a.id === e.target.value);
                if (found) setActiveReport(found);
              }}
              className="rounded-xl border border-border bg-background/80 px-3 py-2 text-xs font-medium text-foreground focus:border-indigo-400 focus:outline-none"
            >
              {analyses.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.fileName} — {a.atsScore}/100 ({formatShortDate(a.createdAt)})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Upload + Configuration Form */}
        <form onSubmit={handleAnalyze} className="glass-card space-y-5 p-6 lg:col-span-5">
          <div>
            <div className="mb-2 flex items-center justify-between">
              <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                1. Upload Resume (PDF, DOCX, TXT • Max 5MB)
              </label>
              <button
                type="button"
                onClick={() => {
                  setFileName("Aarav_Mehta_SWE_Sample.pdf");
                  setResumeText(SAMPLE_RESUME_TEXT);
                  setUploadedMeta(null);
                  setFileError(null);
                  toast({ title: "Sample resume loaded", variant: "info" });
                }}
                className="text-xs font-medium text-indigo-400 hover:text-indigo-300"
              >
                Load sample text
              </button>
            </div>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") fileInputRef.current?.click();
              }}
              className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 py-7 text-center transition ${
                dragOver
                  ? "border-indigo-400 bg-indigo-500/15"
                  : "border-border/80 bg-white/[0.02] hover:border-indigo-400/50 hover:bg-white/[0.04]"
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) processFile(file);
                }}
                className="hidden"
              />
              <UploadCloud className="mb-2 h-8 w-8 text-indigo-400" />
              <p className="text-sm font-semibold text-foreground">
                {extracting ? "Extracting document text..." : "Drop your PDF or DOCX here"}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">or click to browse files from your device</p>
            </div>

            {uploadedMeta && (
              <div className="glass-panel mt-3 flex items-center justify-between p-3 text-xs">
                <div className="flex items-center gap-2.5 min-w-0">
                  <FileText className="h-4 w-4 shrink-0 text-emerald-400" />
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-foreground">{uploadedMeta.fileName}</p>
                    <p className="text-muted-foreground">
                      {uploadedMeta.fileType.toUpperCase()} • {(uploadedMeta.fileSize / 1024).toFixed(1)} KB
                      {uploadedMeta.pageCount ? ` • ${uploadedMeta.pageCount} page(s)` : ""}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setUploadedMeta(null)}
                  aria-label="Clear file badge"
                  className="rounded-lg p-1 text-muted-foreground hover:text-foreground"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>

          {fileError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 p-3 text-xs text-rose-300"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{fileError}</span>
            </div>
          )}

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label htmlFor="resume-text-preview" className="text-xs font-medium text-muted-foreground">
                Extracted Resume Text Preview (Editable)
              </label>
              <span className="text-[11px] text-muted-foreground">
                {resumeText.trim().split(/\s+/).filter(Boolean).length} words
              </span>
            </div>
            <textarea
              id="resume-text-preview"
              rows={6}
              value={resumeText}
              onChange={(e) => setResumeText(e.target.value)}
              placeholder="Extracted PDF/DOCX text will appear here..."
              className="w-full rounded-xl border border-border bg-white/[0.03] p-3 font-mono text-xs leading-relaxed text-foreground focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/25"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="target-role" className="mb-1.5 block text-xs font-medium text-muted-foreground">
                Target Job Title
              </label>
              <input
                id="target-role"
                type="text"
                required
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                placeholder="e.g. Senior Frontend Engineer"
                className="w-full rounded-xl border border-border bg-white/[0.04] px-3.5 py-2 text-sm text-foreground focus:border-indigo-400 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="exp-level" className="mb-1.5 block text-xs font-medium text-muted-foreground">
                Experience Level
              </label>
              <select
                id="exp-level"
                value={experienceLevel}
                onChange={(e) => setExperienceLevel(e.target.value)}
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs text-foreground focus:border-indigo-400 focus:outline-none"
              >
                {EXPERIENCE_LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="target-industry" className="mb-1.5 block text-xs font-medium text-muted-foreground">
                Target Industry
              </label>
              <select
                id="target-industry"
                value={targetIndustry}
                onChange={(e) => setTargetIndustry(e.target.value)}
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs text-foreground focus:border-indigo-400 focus:outline-none"
              >
                {INDUSTRIES.map((ind) => (
                  <option key={ind} value={ind}>
                    {ind}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="optional-jd" className="mb-1.5 block text-xs font-medium text-muted-foreground">
              Paste Job Description (Optional — improves keyword accuracy)
            </label>
            <textarea
              id="optional-jd"
              rows={3}
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              placeholder="Paste target role requirements here..."
              className="w-full rounded-xl border border-border bg-white/[0.03] p-3 text-xs text-foreground focus:border-indigo-400 focus:outline-none"
            />
          </div>

          <MagneticButton type="submit" disabled={analyzing || extracting} className="w-full justify-center py-3">
            <Sparkles className="h-4 w-4" />
            {analyzing ? "Analyzing Resume..." : "Analyze Resume"}
          </MagneticButton>
        </form>

        {/* Right: Structured Diagnostic Results */}
        <div className="space-y-5 lg:col-span-7">
          {analyzing ? (
            <AnalysisSkeleton />
          ) : activeReport ? (
            <>
              {/* Summary Header Card */}
              <div className="glass-card p-6">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <Badge variant={activeReport.mode === "ai" ? "emerald" : "sky"}>
                    {activeReport.modeLabel}
                  </Badge>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        toggleAnalysisPublic(activeReport.id);
                        setActiveReport((prev) =>
                          prev ? { ...prev, isPublic: !prev.isPublic } : prev
                        );
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-foreground hover:bg-white/[0.08]"
                    >
                      {activeReport.isPublic ? (
                        <>
                          <Globe className="h-3.5 w-3.5 text-emerald-400" /> Public Link On
                        </>
                      ) : (
                        <>
                          <Lock className="h-3.5 w-3.5 text-amber-400" /> Private
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => copyShareUrl(activeReport)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-foreground hover:bg-white/[0.08]"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      Share URL
                    </button>

                    <button
                      type="button"
                      onClick={() => exportAnalysisReportPdf(activeReport)}
                      className="btn-gradient py-1.5 text-xs"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Export PDF
                    </button>
                  </div>
                </div>

                <div className="flex flex-col items-center gap-6 sm:flex-row">
                  <CircularGauge score={activeReport.atsScore} />
                  <div className="flex-1 space-y-2 text-center sm:text-left">
                    <h2 className="text-lg font-bold text-foreground">
                      {activeReport.fileName} — {activeReport.targetRole}
                    </h2>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      {activeReport.scoreExplanation}
                    </p>
                    <p className="text-[11px] text-indigo-300">
                      Truthfulness Guarantee: Suggestions only refine verified facts and use bracketed placeholders where metrics are missing.
                    </p>
                  </div>
                </div>

                {/* Result Section Tabs */}
                <div className="mt-6 flex flex-wrap gap-2 border-t border-border/60 pt-4">
                  {(
                    [
                      ["ats", "A. ATS Breakdown"],
                      ["quality", "B. Resume Quality"],
                      ["skills", "C. Skill Analysis"],
                      ["suggestions", "D. Improvements"],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setActiveTab(id)}
                      className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                        activeTab === id
                          ? "bg-indigo-500 text-white"
                          : "border border-border bg-white/[0.03] text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Tab A: ATS Breakdown */}
              {activeTab === "ats" && (
                <div className="grid gap-4 sm:grid-cols-2">
                  {activeReport.categoryScores.map((cat) => (
                    <div key={cat.category} className="glass-card p-5">
                      <div className="mb-2 flex items-center justify-between text-sm font-semibold">
                        <span>{cat.category}</span>
                        <span className="text-indigo-400">
                          {cat.score}/{cat.maxScore}
                        </span>
                      </div>
                      <AnimatedProgressBar value={(cat.score / cat.maxScore) * 100} />
                      <p className="mt-2.5 text-xs leading-relaxed text-muted-foreground">{cat.summary}</p>
                    </div>
                  ))}
                </div>
              )}

              {/* Tab B: Resume Quality */}
              {activeTab === "quality" && (
                <div className="space-y-3">
                  {activeReport.qualityFeedback.map((item) => (
                    <div key={item.section} className="glass-card flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <h3 className="text-sm font-semibold text-foreground">{item.section}</h3>
                          <Badge
                            variant={
                              item.status === "Strong"
                                ? "emerald"
                                : item.status === "Needs Polish"
                                ? "sky"
                                : "amber"
                            }
                          >
                            {item.status}
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground">{item.feedback}</p>
                      </div>
                      <span className="shrink-0 font-mono text-sm font-bold text-indigo-400">
                        {item.score}/100
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {/* Tab C: Skill Analysis */}
              {activeTab === "skills" && (
                <div className="space-y-4">
                  <div className="glass-card p-5">
                    <h3 className="mb-3 text-sm font-semibold">Skill Category Coverage</h3>
                    <div className="h-56 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={activeReport.skillCategories}>
                          <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                          <XAxis dataKey="category" tick={{ fill: "#94a3b8", fontSize: 11 }} />
                          <YAxis allowDecimals={false} tick={{ fill: "#94a3b8", fontSize: 11 }} />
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
                          <Bar dataKey="detectedCount" name="Detected in Resume" fill="#34d399" radius={[6, 6, 0, 0]} />
                          <Bar dataKey="targetCount" name="Role Target" fill="#6366f1" radius={[6, 6, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="glass-card p-5">
                      <h4 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-emerald-400">
                        Detected & Matching Skills
                      </h4>
                      <div className="flex flex-wrap gap-1.5">
                        {activeReport.detectedSkills.map((s) => (
                          <Badge key={s} variant={activeReport.matchingSkills.includes(s) ? "emerald" : "sky"}>
                            <CheckCircle2 className="h-3 w-3" />
                            {s}
                          </Badge>
                        ))}
                      </div>
                    </div>

                    <div className="glass-card p-5">
                      <h4 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-amber-400">
                        Missing & Recommended Skills
                      </h4>
                      <div className="flex flex-wrap gap-1.5">
                        {activeReport.missingSkills.length > 0 ? (
                          activeReport.missingSkills.map((s) => (
                            <Badge key={s} variant="amber">
                              {s}
                            </Badge>
                          ))
                        ) : (
                          <span className="text-xs text-muted-foreground">No critical gaps detected.</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Tab D: Improvement Suggestions */}
              {activeTab === "suggestions" && (
                <div className="space-y-4">
                  <div className="glass-card p-5">
                    <div className="mb-2 flex items-center justify-between">
                      <h3 className="text-sm font-semibold text-foreground">Refined Professional Summary</h3>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(activeReport.improvedSummary);
                          toast({ title: "Summary copied", variant: "success" });
                        }}
                        className="inline-flex items-center gap-1 text-xs font-medium text-indigo-400 hover:text-indigo-300"
                      >
                        <Copy className="h-3.5 w-3.5" />
                        Copy
                      </button>
                    </div>
                    <p className="glass-panel p-3.5 text-xs leading-relaxed text-foreground">
                      {activeReport.improvedSummary}
                    </p>
                  </div>

                  <div className="glass-card space-y-3 p-5">
                    <h3 className="text-sm font-semibold text-foreground">Bullet Point Upgrades</h3>
                    {activeReport.bulletImprovements.map((b, idx) => (
                      <div key={idx} className="glass-panel space-y-2 p-4 text-xs">
                        <p className="text-muted-foreground">
                          <span className="font-semibold text-amber-400">Original: </span>
                          {b.original}
                        </p>
                        <p className="text-foreground">
                          <span className="font-semibold text-emerald-400">Improved: </span>
                          {b.improved}
                        </p>
                        <p className="text-[11px] text-indigo-300">{b.rationale}</p>
                      </div>
                    ))}
                  </div>

                  <div className="glass-card p-5">
                    <h3 className="mb-2.5 text-sm font-semibold text-foreground">Actionable Next Steps</h3>
                    <ul className="space-y-2 text-xs text-muted-foreground">
                      {activeReport.actionableRecommendations.map((r, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-indigo-400" />
                          <span>{r}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
