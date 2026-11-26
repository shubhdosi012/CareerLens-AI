import { useState } from "react";
import { CheckCircle2, Info, MessageSquare, Sparkles } from "lucide-react";
import { useCareerData } from "@/context/CareerDataContext";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { evaluateInterviewAnswerApi, generateInterviewApi } from "@/lib/api";
import { createId } from "@/lib/utils";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { AnimatedProgressBar, MagneticButton } from "@/components/motion/MotionPrimitives";
import type { InterviewCategory } from "@/types/career";

export function InterviewPrepPage() {
  const { user } = useAuth();
  const { latestResumeText, interviewSession, setInterviewSession, updateInterviewQuestion } =
    useCareerData();
  const { toast } = useToast();

  const [targetRole, setTargetRole] = useState(user?.targetRole || "Senior Frontend Engineer");
  const [experienceLevel, setExperienceLevel] = useState<string>(
    user?.experienceLevel || "Mid-Level (3-5 yrs)"
  );
  const [jobDescription, setJobDescription] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<"All" | InterviewCategory>("All");
  const [generating, setGenerating] = useState(false);
  const [evaluatingId, setEvaluatingId] = useState<string | null>(null);

  const handleGenerate = async () => {
    if (!targetRole.trim()) return;
    setGenerating(true);
    try {
      const res = await generateInterviewApi({
        resumeText: latestResumeText,
        targetRole: targetRole.trim(),
        experienceLevel,
        jobDescription: jobDescription.trim(),
      });
      setInterviewSession({
        id: createId("int"),
        createdAt: new Date().toISOString(),
        targetRole: targetRole.trim(),
        experienceLevel,
        mode: res.mode,
        modeLabel: res.modeLabel,
        questions: res.questions,
      });
      toast({
        title: "Interview set ready",
        description: `${res.questions.length} tailored questions generated.`,
        variant: "success",
      });
    } catch (err) {
      toast({
        title: "Generation failed",
        description: err instanceof Error ? err.message : "Could not generate questions.",
        variant: "error",
      });
    } finally {
      setGenerating(false);
    }
  };

  const handleEvaluate = async (questionId: string) => {
    const q = interviewSession?.questions.find((item) => item.id === questionId);
    if (!q || q.userAnswer.trim().length < 12) {
      toast({
        title: "Answer too short",
        description: "Please write at least 12 characters before requesting feedback.",
        variant: "error",
      });
      return;
    }

    setEvaluatingId(questionId);
    try {
      const fb = await evaluateInterviewAnswerApi({
        question: q.question,
        category: q.category,
        targetRole: interviewSession?.targetRole || targetRole,
        userAnswer: q.userAnswer,
      });
      updateInterviewQuestion(questionId, { feedback: fb });
      toast({
        title: `Answer Clarity: ${fb.clarityScore}/100`,
        description: "Review strengths & coaching suggestions below.",
        variant: "success",
      });
    } catch (err) {
      toast({
        title: "Feedback failed",
        description: err instanceof Error ? err.message : "Could not evaluate answer.",
        variant: "error",
      });
    } finally {
      setEvaluatingId(null);
    }
  };

  const questions = interviewSession?.questions || [];
  const filtered =
    categoryFilter === "All"
      ? questions
      : questions.filter((q) => q.category === categoryFilter);
  const practicedCount = questions.filter((q) => Boolean(q.feedback)).length;
  const prepProgress =
    questions.length > 0 ? Math.round((practicedCount / questions.length) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">AI Interview Preparation</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Practice Technical, HR, Behavioral, and Situational questions tailored to your resume and target role.
          </p>
        </div>
        {interviewSession && (
          <Badge variant={interviewSession.mode === "ai" ? "emerald" : "sky"}>
            {interviewSession.modeLabel}
          </Badge>
        )}
      </div>

      <div className="glass-panel flex items-start gap-3 border-amber-400/25 bg-amber-500/10 p-4 text-xs text-amber-200">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
        <p>
          <strong>Practice Disclaimer:</strong> AI interview coaching helps structure clarity and storytelling, and does not guarantee interview outcomes or hiring decisions.
        </p>
      </div>

      {/* Generator Bar */}
      <div className="glass-card grid gap-4 p-5 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <label htmlFor="int-role" className="mb-1.5 block text-xs font-medium text-muted-foreground">
            Target Job Role
          </label>
          <input
            id="int-role"
            type="text"
            value={targetRole}
            onChange={(e) => setTargetRole(e.target.value)}
            className="w-full rounded-xl border border-border bg-white/[0.04] px-3 py-2 text-sm"
          />
        </div>
        <div className="lg:col-span-3">
          <label htmlFor="int-lvl" className="mb-1.5 block text-xs font-medium text-muted-foreground">
            Experience Level
          </label>
          <select
            id="int-lvl"
            value={experienceLevel}
            onChange={(e) => setExperienceLevel(e.target.value)}
            className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
          >
            <option>Student / Fresher</option>
            <option>Junior (1-2 yrs)</option>
            <option>Mid-Level (3-5 yrs)</option>
            <option>Senior (6+ yrs)</option>
          </select>
        </div>
        <div className="lg:col-span-3">
          <label htmlFor="int-jd" className="mb-1.5 block text-xs font-medium text-muted-foreground">
            Optional Job Description Context
          </label>
          <input
            id="int-jd"
            type="text"
            value={jobDescription}
            onChange={(e) => setJobDescription(e.target.value)}
            placeholder="Paste key role focus..."
            className="w-full rounded-xl border border-border bg-white/[0.04] px-3 py-2 text-sm"
          />
        </div>
        <div className="flex items-end lg:col-span-2">
          <MagneticButton onClick={handleGenerate} disabled={generating} className="w-full justify-center">
            <Sparkles className="h-4 w-4" />
            {generating ? "Generating..." : "Generate"}
          </MagneticButton>
        </div>
      </div>

      {questions.length === 0 ? (
        <EmptyState
          icon={MessageSquare}
          title="Generate Your Tailored Practice Set"
          description="Click Generate above to create Technical, Behavioral, Situational, and HR questions grounded in your latest resume."
          action={
            <MagneticButton onClick={handleGenerate} disabled={generating}>
              <Sparkles className="h-4 w-4" />
              Start Interview Practice
            </MagneticButton>
          }
        />
      ) : (
        <>
          {/* Progress + Category Filter */}
          <div className="glass-card flex flex-wrap items-center justify-between gap-4 p-5">
            <div className="min-w-[240px] flex-1">
              <div className="mb-1.5 flex justify-between text-xs font-semibold">
                <span>Interview Preparation Progress</span>
                <span className="text-indigo-400">
                  {practicedCount}/{questions.length} practiced ({prepProgress}%)
                </span>
              </div>
              <AnimatedProgressBar value={prepProgress} />
            </div>

            <div className="flex flex-wrap gap-1.5 text-xs">
              {(["All", "Technical", "Behavioral", "Situational", "HR"] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`rounded-lg px-3 py-1.5 font-medium transition ${
                    categoryFilter === cat
                      ? "bg-indigo-500 text-white"
                      : "border border-border text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            {filtered.map((q) => (
              <div key={q.id} className="glass-card space-y-4 p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge variant="indigo">{q.category}</Badge>
                  {q.feedback && (
                    <Badge variant="emerald">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Practiced • Clarity {q.feedback.clarityScore}/100
                    </Badge>
                  )}
                </div>

                <div>
                  <h2 className="text-base font-bold text-foreground">{q.question}</h2>
                  <p className="mt-1 text-xs text-muted-foreground">Why interviewers ask this: {q.whyAsked}</p>
                </div>

                <div className="glass-panel p-3.5">
                  <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-sky-400">
                    Sample Answer Framework
                  </p>
                  <ul className="space-y-1 text-xs text-muted-foreground">
                    {q.answerFramework.map((step, i) => (
                      <li key={i}>• {step}</li>
                    ))}
                  </ul>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
                    Your Practice Answer
                  </label>
                  <textarea
                    rows={4}
                    value={q.userAnswer}
                    onChange={(e) => updateInterviewQuestion(q.id, { userAnswer: e.target.value })}
                    placeholder="Draft your response here using real examples from your work..."
                    className="w-full rounded-xl border border-border bg-white/[0.03] p-3 text-xs leading-relaxed text-foreground focus:border-indigo-400 focus:outline-none"
                  />
                  <div className="mt-2.5 flex justify-end">
                    <MagneticButton
                      type="button"
                      disabled={evaluatingId === q.id}
                      onClick={() => handleEvaluate(q.id)}
                      className="py-2 text-xs"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      {evaluatingId === q.id ? "Evaluating..." : "Get AI Feedback"}
                    </MagneticButton>
                  </div>
                </div>

                {q.feedback && (
                  <div className="glass-panel space-y-3 border-emerald-500/25 bg-emerald-500/[0.04] p-4 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-foreground">AI Feedback Breakdown</span>
                      <span className="text-[11px] text-muted-foreground">{q.feedback.modeLabel}</span>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <p className="mb-1 font-semibold text-emerald-400">Strengths</p>
                        <ul className="space-y-1 text-muted-foreground">
                          {q.feedback.strengths.map((s, i) => (
                            <li key={i}>• {s}</li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <p className="mb-1 font-semibold text-amber-400">Suggested Improvements</p>
                        <ul className="space-y-1 text-muted-foreground">
                          {q.feedback.improvements.map((s, i) => (
                            <li key={i}>• {s}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                    <p className="border-t border-border/50 pt-2 text-foreground/90">
                      <strong>Suggested Outline:</strong> {q.feedback.suggestedOutline}
                    </p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
