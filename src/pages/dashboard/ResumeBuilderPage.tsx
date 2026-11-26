import { useState } from "react";
import { Download, Plus, Save, Sparkles, Trash2 } from "lucide-react";
import { useCareerData } from "@/context/CareerDataContext";
import { useToast } from "@/context/ToastContext";
import { improveResumeTextApi } from "@/lib/api";
import { exportResumePdf } from "@/lib/pdfExport";
import { createId } from "@/lib/utils";
import { Badge } from "@/components/ui/Badge";
import { MagneticButton } from "@/components/motion/MotionPrimitives";
import type { ResumeBuilderData, ResumeTemplateId } from "@/types/career";

const TEMPLATES: { id: ResumeTemplateId; label: string; desc: string }[] = [
  { id: "minimal", label: "Minimal", desc: "Clean single-column typography" },
  { id: "modern", label: "Modern", desc: "Accent header & crisp dividers" },
  { id: "corporate", label: "Corporate", desc: "Executive classic structure" },
  { id: "student", label: "Student / Fresher", desc: "Highlights projects & education" },
];

export function ResumeBuilderPage() {
  const { resumeVersions, saveResumeVersion, deleteResumeVersion } = useCareerData();
  const { toast } = useToast();

  const [doc, setDoc] = useState<ResumeBuilderData>(() => resumeVersions[0]);
  const [skillInput, setSkillInput] = useState("");
  const [improvingKey, setImprovingKey] = useState<string | null>(null);

  const handleSave = (asNew = false) => {
    const next: ResumeBuilderData = {
      ...doc,
      id: asNew ? createId("res") : doc.id,
      versionName: asNew ? `${doc.versionName} (Copy)` : doc.versionName,
      updatedAt: new Date().toISOString(),
    };
    setDoc(next);
    saveResumeVersion(next);
    toast({
      title: asNew ? "Saved as new resume version" : "Resume version updated",
      description: next.versionName,
      variant: "success",
    });
  };

  const handleImproveSummary = async () => {
    if (!doc.summary.trim()) return;
    setImprovingKey("summary");
    try {
      const res = await improveResumeTextApi({
        type: "summary",
        content: doc.summary,
        targetRole: doc.headline || "Software Engineer",
      });
      setDoc((prev) => ({ ...prev, summary: res.improved }));
      toast({ title: "Summary refined truthfully", description: res.modeLabel, variant: "success" });
    } catch (err) {
      toast({
        title: "Refinement failed",
        description: err instanceof Error ? err.message : "Could not refine summary.",
        variant: "error",
      });
    } finally {
      setImprovingKey(null);
    }
  };

  const handleImproveBullet = async (expId: string, bulletIdx: number) => {
    const exp = doc.experience.find((e) => e.id === expId);
    const bullet = exp?.bullets[bulletIdx];
    if (!bullet || !bullet.trim()) return;
    const key = `${expId}_${bulletIdx}`;
    setImprovingKey(key);
    try {
      const res = await improveResumeTextApi({
        type: "bullet",
        content: bullet,
        targetRole: exp.role || doc.headline,
      });
      setDoc((prev) => ({
        ...prev,
        experience: prev.experience.map((e) =>
          e.id === expId
            ? {
                ...e,
                bullets: e.bullets.map((b, i) => (i === bulletIdx ? res.improved : b)),
              }
            : e
        ),
      }));
      toast({ title: "Bullet improved", description: res.rationale, variant: "success" });
    } catch (err) {
      toast({
        title: "Refinement failed",
        description: err instanceof Error ? err.message : "Could not refine bullet.",
        variant: "error",
      });
    } finally {
      setImprovingKey(null);
    }
  };

  const addSkill = () => {
    const clean = skillInput.trim();
    if (!clean || doc.skills.includes(clean)) return;
    setDoc((prev) => ({ ...prev, skills: [...prev.skills, clean] }));
    setSkillInput("");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">AI Resume Builder</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Edit truthful sections, switch templates, polish wording with AI, save versions, and export clean PDFs.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Select saved resume version"
            value={doc.id}
            onChange={(e) => {
              const found = resumeVersions.find((v) => v.id === e.target.value);
              if (found) setDoc(found);
            }}
            className="rounded-xl border border-border bg-background/80 px-3 py-2 text-xs font-medium text-foreground"
          >
            {resumeVersions.map((v) => (
              <option key={v.id} value={v.id}>
                {v.versionName}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => handleSave(false)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-white/[0.04] px-3 py-2 text-xs font-semibold hover:bg-white/[0.08]"
          >
            <Save className="h-3.5 w-3.5" />
            Save
          </button>

          <button
            type="button"
            onClick={() => handleSave(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-white/[0.04] px-3 py-2 text-xs font-semibold hover:bg-white/[0.08]"
          >
            <Plus className="h-3.5 w-3.5" />
            Save Copy
          </button>

          {resumeVersions.length > 1 && (
            <button
              type="button"
              onClick={() => {
                deleteResumeVersion(doc.id);
                const next = resumeVersions.find((v) => v.id !== doc.id);
                if (next) setDoc(next);
                toast({ title: "Resume version deleted", variant: "info" });
              }}
              aria-label="Delete resume version"
              className="rounded-xl border border-rose-500/30 p-2 text-rose-400 hover:bg-rose-500/10"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}

          <MagneticButton onClick={() => exportResumePdf(doc)} className="py-2 text-xs">
            <Download className="h-3.5 w-3.5" />
            Export PDF
          </MagneticButton>
        </div>
      </div>

      {/* Template Selector */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {TEMPLATES.map((tpl) => (
          <button
            key={tpl.id}
            type="button"
            onClick={() => setDoc((prev) => ({ ...prev, template: tpl.id }))}
            className={`glass-card p-3.5 text-left transition ${
              doc.template === tpl.id
                ? "border-indigo-400/60 bg-indigo-500/10 ring-1 ring-indigo-500/30"
                : "hover:border-white/20"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-foreground">{tpl.label}</span>
              {doc.template === tpl.id && <Badge variant="indigo">Active</Badge>}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">{tpl.desc}</p>
          </button>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-12">
        {/* Left: Editor */}
        <div className="glass-card space-y-5 p-6 xl:col-span-6">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-muted-foreground">Version Name</label>
              <input
                type="text"
                value={doc.versionName}
                onChange={(e) => setDoc({ ...doc, versionName: e.target.value })}
                className="w-full rounded-xl border border-border bg-white/[0.04] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-muted-foreground">Full Name</label>
              <input
                type="text"
                value={doc.fullName}
                onChange={(e) => setDoc({ ...doc, fullName: e.target.value })}
                className="w-full rounded-xl border border-border bg-white/[0.04] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-muted-foreground">Headline / Target Role</label>
              <input
                type="text"
                value={doc.headline}
                onChange={(e) => setDoc({ ...doc, headline: e.target.value })}
                className="w-full rounded-xl border border-border bg-white/[0.04] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-muted-foreground">Email</label>
              <input
                type="email"
                value={doc.email}
                onChange={(e) => setDoc({ ...doc, email: e.target.value })}
                className="w-full rounded-xl border border-border bg-white/[0.04] px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-muted-foreground">Phone</label>
              <input
                type="text"
                value={doc.phone}
                onChange={(e) => setDoc({ ...doc, phone: e.target.value })}
                className="w-full rounded-xl border border-border bg-white/[0.04] px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-muted-foreground">Location</label>
              <input
                type="text"
                value={doc.location}
                onChange={(e) => setDoc({ ...doc, location: e.target.value })}
                className="w-full rounded-xl border border-border bg-white/[0.04] px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-muted-foreground">Website / GitHub</label>
              <input
                type="text"
                value={doc.website}
                onChange={(e) => setDoc({ ...doc, website: e.target.value })}
                className="w-full rounded-xl border border-border bg-white/[0.04] px-3 py-2 text-xs"
              />
            </div>
          </div>

          {/* Summary */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-xs font-medium text-muted-foreground">Professional Summary</label>
              <button
                type="button"
                disabled={improvingKey === "summary"}
                onClick={handleImproveSummary}
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-400 hover:text-indigo-300"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {improvingKey === "summary" ? "Refining..." : "AI Improve Summary"}
              </button>
            </div>
            <textarea
              rows={3}
              value={doc.summary}
              onChange={(e) => setDoc({ ...doc, summary: e.target.value })}
              className="w-full rounded-xl border border-border bg-white/[0.04] p-3 text-xs leading-relaxed"
            />
          </div>

          {/* Skills */}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-muted-foreground">Skills</label>
            <div className="mb-2 flex gap-2">
              <input
                type="text"
                value={skillInput}
                onChange={(e) => setSkillInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addSkill();
                  }
                }}
                placeholder="Add skill (e.g. GraphQL)"
                className="flex-1 rounded-xl border border-border bg-white/[0.04] px-3 py-1.5 text-xs"
              />
              <button
                type="button"
                onClick={addSkill}
                className="rounded-xl bg-indigo-500/20 px-3 py-1.5 text-xs font-semibold text-indigo-300"
              >
                Add
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {doc.skills.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setDoc({ ...doc, skills: doc.skills.filter((k) => k !== s) })}
                  className="rounded-full border border-border bg-white/[0.05] px-2.5 py-0.5 text-xs hover:border-rose-400/50"
                  title="Click to remove"
                >
                  {s} ×
                </button>
              ))}
            </div>
          </div>

          {/* Experience */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Experience
              </span>
              <button
                type="button"
                onClick={() =>
                  setDoc({
                    ...doc,
                    experience: [
                      ...doc.experience,
                      {
                        id: createId("exp"),
                        company: "Company Name",
                        role: "Role Title",
                        location: "Remote",
                        period: "2024 – Present",
                        bullets: ["Describe a key responsibility or measurable result."],
                      },
                    ],
                  })
                }
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-400"
              >
                <Plus className="h-3.5 w-3.5" /> Add Role
              </button>
            </div>

            {doc.experience.map((exp) => (
              <div key={exp.id} className="glass-panel space-y-2.5 p-3.5">
                <div className="grid gap-2 sm:grid-cols-3">
                  <input
                    type="text"
                    value={exp.role}
                    onChange={(e) =>
                      setDoc({
                        ...doc,
                        experience: doc.experience.map((x) =>
                          x.id === exp.id ? { ...x, role: e.target.value } : x
                        ),
                      })
                    }
                    placeholder="Role"
                    className="rounded-lg border border-border bg-white/[0.03] px-2.5 py-1.5 text-xs font-semibold"
                  />
                  <input
                    type="text"
                    value={exp.company}
                    onChange={(e) =>
                      setDoc({
                        ...doc,
                        experience: doc.experience.map((x) =>
                          x.id === exp.id ? { ...x, company: e.target.value } : x
                        ),
                      })
                    }
                    placeholder="Company"
                    className="rounded-lg border border-border bg-white/[0.03] px-2.5 py-1.5 text-xs"
                  />
                  <input
                    type="text"
                    value={exp.period}
                    onChange={(e) =>
                      setDoc({
                        ...doc,
                        experience: doc.experience.map((x) =>
                          x.id === exp.id ? { ...x, period: e.target.value } : x
                        ),
                      })
                    }
                    placeholder="Period"
                    className="rounded-lg border border-border bg-white/[0.03] px-2.5 py-1.5 text-xs"
                  />
                </div>

                {exp.bullets.map((b, bIdx) => (
                  <div key={bIdx} className="flex items-start gap-2">
                    <textarea
                      rows={2}
                      value={b}
                      onChange={(e) =>
                        setDoc({
                          ...doc,
                          experience: doc.experience.map((x) =>
                            x.id === exp.id
                              ? {
                                  ...x,
                                  bullets: x.bullets.map((item, i) => (i === bIdx ? e.target.value : item)),
                                }
                              : x
                          ),
                        })
                      }
                      className="flex-1 rounded-lg border border-border bg-white/[0.03] p-2 text-xs"
                    />
                    <button
                      type="button"
                      disabled={improvingKey === `${exp.id}_${bIdx}`}
                      onClick={() => handleImproveBullet(exp.id, bIdx)}
                      title="AI Improve Bullet"
                      className="rounded-lg border border-indigo-400/30 bg-indigo-500/10 p-2 text-indigo-300 hover:bg-indigo-500/20"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}

                <div className="flex justify-between text-[11px]">
                  <button
                    type="button"
                    onClick={() =>
                      setDoc({
                        ...doc,
                        experience: doc.experience.map((x) =>
                          x.id === exp.id ? { ...x, bullets: [...x.bullets, ""] } : x
                        ),
                      })
                    }
                    className="text-indigo-400 hover:underline"
                  >
                    + Add bullet
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setDoc({ ...doc, experience: doc.experience.filter((x) => x.id !== exp.id) })
                    }
                    className="text-rose-400 hover:underline"
                  >
                    Remove role
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Education */}
          <div className="space-y-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Education
            </span>
            {doc.education.map((edu) => (
              <div key={edu.id} className="glass-panel grid gap-2 p-3 sm:grid-cols-3">
                <input
                  type="text"
                  value={edu.degree}
                  onChange={(e) =>
                    setDoc({
                      ...doc,
                      education: doc.education.map((x) =>
                        x.id === edu.id ? { ...x, degree: e.target.value } : x
                      ),
                    })
                  }
                  className="rounded-lg border border-border bg-white/[0.03] px-2.5 py-1.5 text-xs font-semibold"
                />
                <input
                  type="text"
                  value={edu.institution}
                  onChange={(e) =>
                    setDoc({
                      ...doc,
                      education: doc.education.map((x) =>
                        x.id === edu.id ? { ...x, institution: e.target.value } : x
                      ),
                    })
                  }
                  className="rounded-lg border border-border bg-white/[0.03] px-2.5 py-1.5 text-xs"
                />
                <input
                  type="text"
                  value={edu.period}
                  onChange={(e) =>
                    setDoc({
                      ...doc,
                      education: doc.education.map((x) =>
                        x.id === edu.id ? { ...x, period: e.target.value } : x
                      ),
                    })
                  }
                  className="rounded-lg border border-border bg-white/[0.03] px-2.5 py-1.5 text-xs"
                />
              </div>
            ))}
          </div>
        </div>

        {/* Right: Live Resume Preview */}
        <div className="xl:col-span-6">
          <div className="sticky top-20 rounded-2xl border border-slate-200 bg-white p-7 text-slate-900 shadow-2xl sm:p-9">
            {/* Template-aware header */}
            <header
              className={
                doc.template === "modern"
                  ? "border-l-4 border-indigo-600 pl-4"
                  : doc.template === "corporate"
                  ? "border-b-2 border-slate-900 pb-4 text-center"
                  : doc.template === "student"
                  ? "rounded-xl bg-slate-50 p-4"
                  : "border-b border-slate-200 pb-4"
              }
            >
              <h2 className="text-2xl font-bold tracking-tight text-slate-900">{doc.fullName}</h2>
              <p
                className={`text-sm font-semibold ${
                  doc.template === "corporate" ? "text-slate-700" : "text-indigo-600"
                }`}
              >
                {doc.headline}
              </p>
              <p className="mt-1.5 text-xs text-slate-500">
                {[doc.email, doc.phone, doc.location, doc.website].filter(Boolean).join("  •  ")}
              </p>
            </header>

            {doc.summary && (
              <section className="mt-5">
                <h3 className="mb-1.5 border-b border-slate-200 pb-1 text-xs font-bold uppercase tracking-wider text-indigo-700">
                  Professional Summary
                </h3>
                <p className="text-xs leading-relaxed text-slate-700">{doc.summary}</p>
              </section>
            )}

            {doc.template === "student" && doc.education.length > 0 && (
              <section className="mt-5">
                <h3 className="mb-1.5 border-b border-slate-200 pb-1 text-xs font-bold uppercase tracking-wider text-indigo-700">
                  Education
                </h3>
                {doc.education.map((edu) => (
                  <div key={edu.id} className="text-xs">
                    <div className="flex justify-between font-semibold text-slate-900">
                      <span>{edu.degree}</span>
                      <span className="text-slate-500">{edu.period}</span>
                    </div>
                    <p className="text-slate-600">{edu.institution}</p>
                  </div>
                ))}
              </section>
            )}

            {doc.skills.length > 0 && (
              <section className="mt-5">
                <h3 className="mb-1.5 border-b border-slate-200 pb-1 text-xs font-bold uppercase tracking-wider text-indigo-700">
                  Skills
                </h3>
                <p className="text-xs leading-relaxed text-slate-700">{doc.skills.join(" • ")}</p>
              </section>
            )}

            {doc.experience.length > 0 && (
              <section className="mt-5">
                <h3 className="mb-2 border-b border-slate-200 pb-1 text-xs font-bold uppercase tracking-wider text-indigo-700">
                  Experience
                </h3>
                <div className="space-y-3.5">
                  {doc.experience.map((exp) => (
                    <div key={exp.id}>
                      <div className="flex flex-wrap justify-between text-xs font-bold text-slate-900">
                        <span>
                          {exp.role} — {exp.company}
                        </span>
                        <span className="font-medium text-slate-500">{exp.period}</span>
                      </div>
                      <ul className="mt-1 list-disc space-y-1 pl-4 text-xs text-slate-700">
                        {exp.bullets.filter((b) => b.trim()).map((b, i) => (
                          <li key={i}>{b}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {doc.template !== "student" && doc.education.length > 0 && (
              <section className="mt-5">
                <h3 className="mb-1.5 border-b border-slate-200 pb-1 text-xs font-bold uppercase tracking-wider text-indigo-700">
                  Education
                </h3>
                {doc.education.map((edu) => (
                  <div key={edu.id} className="text-xs">
                    <div className="flex justify-between font-semibold text-slate-900">
                      <span>{edu.degree}</span>
                      <span className="text-slate-500">{edu.period}</span>
                    </div>
                    <p className="text-slate-600">{edu.institution}</p>
                  </div>
                ))}
              </section>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
