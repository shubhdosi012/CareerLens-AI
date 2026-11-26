import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  BarChart3,
  Bot,
  Briefcase,
  Check,
  CheckCircle2,
  ChevronDown,
  Compass,
  FileSearch,
  FileText,
  Layers,
  Menu,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
  Target,
  UploadCloud,
  X,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useCareerData } from "@/context/CareerDataContext";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { Badge } from "@/components/ui/Badge";
import {
  AnimatedCounter,
  AnimatedProgressBar,
  CircularGauge,
  MagneticButton,
  ScrollReveal,
  TiltCard,
} from "@/components/motion/MotionPrimitives";

const FEATURES = [
  {
    icon: FileSearch,
    title: "AI Resume & ATS Analyzer",
    desc: "Upload PDF or DOCX resumes to get an explainable ATS score, section-by-section feedback, and truthful wording upgrades.",
    tag: "Core Engine",
  },
  {
    icon: Target,
    title: "Job Description Matcher",
    desc: "Compare your resume against any job posting to uncover matched keywords, missing skills, and compatibility estimates.",
    tag: "Precision Match",
  },
  {
    icon: Layers,
    title: "Skill Gap & Radar Mapping",
    desc: "Visualize Beginner, Intermediate, and Advanced competencies against your target role with prioritized learning topics.",
    tag: "Skill Intel",
  },
  {
    icon: FileText,
    title: "Truthful AI Resume Builder",
    desc: "Switch across Minimal, Modern, Corporate, and Student templates with live preview, AI polish, version history, and PDF export.",
    tag: "4 Templates",
  },
  {
    icon: Bot,
    title: "AI Interview Preparation",
    desc: "Practice role-tailored Technical, Behavioral, HR, and Situational questions with STAR frameworks and constructive feedback.",
    tag: "Mock Coach",
  },
  {
    icon: Compass,
    title: "Career Roadmap & Kanban Tracker",
    desc: "Follow weekly skill milestones across 6 career tracks while managing every application from Wishlist to Offer.",
    tag: "End-to-End",
  },
];

const BEFORE_AFTER_EXAMPLES = [
  {
    role: "Software Engineer",
    before: "Worked on the company dashboard and fixed bugs in the backend API.",
    after:
      "Built modular React and TypeScript dashboard views for 18,000+ monthly active users and optimized PostgreSQL API queries, cutting p95 latency from 420ms to 165ms.",
    note: "Reframes existing work around verified scope and real outcomes without fabricating credentials.",
  },
  {
    role: "Data Analyst",
    before: "Made Tableau dashboards and wrote SQL queries for marketing team.",
    after:
      "Engineered automated SQL cohort pipelines and interactive Tableau KPI dashboards used weekly by Marketing leads to monitor funnel conversion.",
    note: "Highlights business stakeholder value and technical depth clearly.",
  },
];

const SAMPLE_TESTIMONIALS = [
  {
    quote:
      "Seeing the exact missing keywords beside my existing bullets helped me tailor my resume honestly in 20 minutes instead of guessing.",
    name: "Priya N.",
    role: "Frontend Engineer (Sample Testimonial)",
    badge: "Illustrative Preview",
  },
  {
    quote:
      "The Interview Prep feedback pushed me to tighten my STAR stories and quantify the projects I had already shipped.",
    name: "Marcus T.",
    role: "Product Data Analyst (Sample Testimonial)",
    badge: "Illustrative Preview",
  },
  {
    quote:
      "Having the Skill Gap radar, Resume Builder, and Kanban Tracker in one calm workspace replaced four scattered spreadsheets.",
    name: "Elena R.",
    role: "CS Graduate (Sample Testimonial)",
    badge: "Illustrative Preview",
  },
];

const FAQS = [
  {
    q: "Does CareerLens AI ever invent fake experience or skills on my resume?",
    a: "Never. Our analysis and rewriting prompts strictly prohibit fabricating companies, metrics, credentials, or skills. When quantifiable impact is missing, we use bracketed placeholders like [X%] so you fill in only verified facts.",
  },
  {
    q: "Are ATS and Job Match scores guaranteed employer results?",
    a: "No. Match and ATS scores are transparent, explainable estimates based on structure, clarity, and keyword alignment. Every employer configures their own ATS filters and human review rubric.",
  },
  {
    q: "What file formats can I upload?",
    a: "You can drag and drop text-based PDF, DOCX, or TXT resumes up to 5 MB. Text is extracted cleanly so you can inspect and edit it before running an analysis.",
  },
  {
    q: "Can I try everything without configuring API keys first?",
    a: "Yes. When GEMINI_API_KEY or Supabase credentials are not set, CareerLens AI automatically runs in clearly labeled Demo Mode with deterministic local analysis and sample data.",
  },
];

export function LandingPage() {
  const { user, signInDemo } = useAuth();
  const { theme, toggleTheme } = useCareerData();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [beforeAfterIdx, setBeforeAfterIdx] = useState(0);
  const [showAfter, setShowAfter] = useState(true);
  const [annualBilling, setAnnualBilling] = useState(true);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [previewRole, setPreviewRole] = useState<"swe" | "data" | "ux">("swe");

  const handleAnalyzeClick = () => {
    if (!user) {
      signInDemo();
    }
    navigate("/dashboard/analyzer");
  };

  const previewData = {
    swe: {
      title: "Senior Frontend Engineer",
      score: 84,
      matched: ["TypeScript", "React", "Next.js", "REST APIs"],
      missing: ["Playwright", "Design Systems"],
      bars: [
        { label: "Keywords & Role Fit", pct: 87 },
        { label: "Impact Quantification", pct: 84 },
        { label: "ATS Structure", pct: 88 },
      ],
    },
    data: {
      title: "Product Data Analyst",
      score: 79,
      matched: ["SQL", "PostgreSQL", "Analytics", "Communication"],
      missing: ["Tableau", "A/B Testing"],
      bars: [
        { label: "Keywords & Role Fit", pct: 76 },
        { label: "Impact Quantification", pct: 82 },
        { label: "ATS Structure", pct: 85 },
      ],
    },
    ux: {
      title: "Product Designer (UI/UX)",
      score: 74,
      matched: ["Accessibility", "Collaboration", "Design Thinking"],
      missing: ["Figma Variables", "Usability Testing"],
      bars: [
        { label: "Keywords & Role Fit", pct: 71 },
        { label: "Impact Quantification", pct: 74 },
        { label: "ATS Structure", pct: 82 },
      ],
    },
  }[previewRole];

  return (
    <div className="min-h-screen text-foreground">
      {/* Sticky Glass Navbar */}
      <header className="sticky top-0 z-50 border-b border-border/60 bg-background/75 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" aria-label="CareerLens AI Home">
            <BrandLogo />
          </Link>

          <nav className="hidden items-center gap-7 text-sm font-medium text-muted-foreground md:flex">
            <a href="#features" className="transition hover:text-foreground">
              Features
            </a>
            <a href="#how-it-works" className="transition hover:text-foreground">
              How It Works
            </a>
            <a href="#pricing" className="transition hover:text-foreground">
              Pricing
            </a>
            <a href="#about" className="transition hover:text-foreground">
              About
            </a>
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
              className="rounded-xl border border-border bg-white/5 p-2 text-muted-foreground transition hover:text-foreground"
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            {user ? (
              <Link to="/dashboard" className="btn-gradient py-2">
                Open Dashboard
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-xl px-3.5 py-2 text-sm font-medium text-muted-foreground transition hover:text-foreground"
                >
                  Login
                </Link>
                <Link to="/signup" className="btn-gradient py-2">
                  Get Started
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </>
            )}
          </div>

          <div className="flex items-center gap-2 md:hidden">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="rounded-xl border border-border p-2 text-muted-foreground"
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="rounded-xl border border-border p-2 text-foreground"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="border-t border-border/60 bg-background/95 px-4 py-4 md:hidden"
            >
              <div className="flex flex-col gap-3 text-sm font-medium">
                <a href="#features" onClick={() => setMobileMenuOpen(false)} className="py-1.5">
                  Features
                </a>
                <a href="#how-it-works" onClick={() => setMobileMenuOpen(false)} className="py-1.5">
                  How It Works
                </a>
                <a href="#pricing" onClick={() => setMobileMenuOpen(false)} className="py-1.5">
                  Pricing
                </a>
                <a href="#about" onClick={() => setMobileMenuOpen(false)} className="py-1.5">
                  About
                </a>
                <div className="mt-2 flex gap-2">
                  <Link to="/login" className="flex-1 rounded-xl border border-border py-2 text-center">
                    Login
                  </Link>
                  <Link to="/signup" className="btn-gradient flex-1 justify-center py-2">
                    Get Started
                  </Link>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden pb-20 pt-14 sm:pt-20 lg:pb-28 lg:pt-24">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="lg:col-span-6"
          >
            <Badge variant="indigo" className="mb-5 px-3 py-1">
              <Sparkles className="h-3.5 w-3.5" />
              CareerLens AI • Built with Gemini & Supabase
            </Badge>

            <h1 className="font-display text-4xl font-extrabold tracking-tight text-foreground sm:text-5xl lg:text-[3.4rem] lg:leading-[1.08]">
              Your Resume Deserves{" "}
              <span className="gradient-text">More Than a Quick Look.</span>
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              Analyze your resume, discover skill gaps, match job opportunities, and prepare for your next interview with AI — without ever fabricating experience.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <MagneticButton onClick={handleAnalyzeClick} className="px-6 py-3 text-sm sm:text-base">
                Analyze My Resume
                <ArrowRight className="h-4 w-4" />
              </MagneticButton>
              <a
                href="#features"
                className="inline-flex items-center gap-2 rounded-xl border border-border bg-white/5 px-5 py-3 text-sm font-semibold text-foreground transition hover:bg-white/10"
              >
                Explore Features
              </a>
            </div>

            {/* Illustrative Trust Stats */}
            <div className="mt-10 border-t border-border/60 pt-6">
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <p className="text-2xl font-bold text-foreground">
                    <AnimatedCounter value={4} suffix=" Formats" />
                  </p>
                  <p className="text-xs text-muted-foreground">PDF, DOCX, TXT & Builder</p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-foreground">
                    <AnimatedCounter value={84} suffix="/100" />
                  </p>
                  <p className="text-xs text-muted-foreground">Illustrative Sample ATS Avg</p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-foreground">
                    <AnimatedCounter value={6} suffix=" Tracks" />
                  </p>
                  <p className="text-xs text-muted-foreground">Guided Career Roadmaps</p>
                </div>
              </div>
              <p className="mt-2 text-[11px] text-muted-foreground/80">
                * Sample benchmark figures shown above are illustrative product demonstrations.
              </p>
            </div>
          </motion.div>

          {/* Animated Resume Analysis Visual */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="relative lg:col-span-6"
          >
            <div className="glass-card relative p-5 sm:p-7">
              {/* Subtle animated scan bar */}
              <motion.div
                animate={{ y: [0, 210, 0] }}
                transition={{ duration: 5.5, repeat: Infinity, ease: "easeInOut" }}
                className="pointer-events-none absolute inset-x-6 top-14 h-px bg-gradient-to-r from-transparent via-cyan-400/70 to-transparent shadow-[0_0_14px_rgba(34,211,238,0.8)]"
              />

              <div className="mb-5 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-400">
                    <FileText className="h-4.5 w-4.5" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-foreground">Aarav_Mehta_SWE_Sample.pdf</p>
                    <p className="text-xs text-muted-foreground">Illustrative Live Scan Preview</p>
                  </div>
                </div>
                <Badge variant="emerald">ATS Ready</Badge>
              </div>

              <div className="grid gap-4 sm:grid-cols-5">
                <div className="glass-panel flex flex-col items-center justify-center p-4 sm:col-span-2">
                  <CircularGauge score={84} size={126} strokeWidth={10} label="Sample ATS" />
                  <span className="mt-2 text-xs font-medium text-emerald-400">+13 pts vs v1 draft</span>
                </div>

                <div className="space-y-3 sm:col-span-3">
                  <div className="glass-panel p-3">
                    <div className="mb-1.5 flex justify-between text-xs font-medium">
                      <span>Keyword Alignment</span>
                      <span className="text-indigo-400">87%</span>
                    </div>
                    <AnimatedProgressBar value={87} />
                  </div>
                  <div className="glass-panel p-3">
                    <div className="mb-1.5 flex justify-between text-xs font-medium">
                      <span>Impact Quantification</span>
                      <span className="text-sky-400">84%</span>
                    </div>
                    <AnimatedProgressBar value={84} />
                  </div>
                  <div className="glass-panel p-3">
                    <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Skill Match Indicators
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      <Badge variant="emerald">TypeScript ✓</Badge>
                      <Badge variant="emerald">React ✓</Badge>
                      <Badge variant="sky">Node.js ✓</Badge>
                      <Badge variant="amber">Playwright (Gap)</Badge>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Floating ATS Card */}
            <motion.div
              animate={{ y: [0, -8, 0] }}
              transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut" }}
              className="glass-card mt-4 flex items-center justify-between px-4 py-3 sm:absolute sm:-bottom-6 sm:-left-6 sm:mt-0 sm:w-72"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-foreground">Zero Fabricated Claims</p>
                  <p className="text-[11px] text-muted-foreground">100% grounded in your PDF/DOCX</p>
                </div>
              </div>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <ScrollReveal className="mx-auto max-w-2xl text-center">
            <Badge variant="sky" className="mb-3">
              3-Step Workflow
            </Badge>
            <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
              From Raw Resume to Interview Confidence
            </h2>
            <p className="mt-3 text-sm text-muted-foreground sm:text-base">
              Upload your document once and unlock diagnostics across ATS scoring, job matching, skill gaps, and mock practice.
            </p>
          </ScrollReveal>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {[
              {
                step: "01",
                icon: UploadCloud,
                title: "Upload PDF or DOCX",
                desc: "Drag and drop your resume. CareerLens validates file type and extracts clean text you can inspect immediately.",
              },
              {
                step: "02",
                icon: Sparkles,
                title: "Run Diagnostics & Job Match",
                desc: "Receive an explainable ATS breakdown, missing keyword insights, and truthful bullet-point rewrites tailored to your target role.",
              },
              {
                step: "03",
                icon: BarChart3,
                title: "Close Gaps & Track Applications",
                desc: "Follow a structured career roadmap, rehearse tailored interview questions, and manage applications on a visual Kanban board.",
              },
            ].map((item, idx) => (
              <ScrollReveal key={item.step} delay={idx * 0.08}>
                <TiltCard className="h-full p-6">
                  <div className="mb-4 flex items-center justify-between">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-400">
                      <item.icon className="h-5 w-5" />
                    </div>
                    <span className="font-mono text-xs font-semibold text-muted-foreground">STEP {item.step}</span>
                  </div>
                  <h3 className="text-lg font-semibold text-foreground">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{item.desc}</p>
                </TiltCard>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* Features Showcase */}
      <section id="features" className="py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <ScrollReveal className="mx-auto max-w-2xl text-center">
            <Badge variant="indigo" className="mb-3">
              Complete Career Suite
            </Badge>
            <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
              Every Tool You Need in One Cohesive Workspace
            </h2>
          </ScrollReveal>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feat, idx) => (
              <ScrollReveal key={feat.title} delay={idx * 0.06}>
                <TiltCard className="flex h-full flex-col justify-between p-6">
                  <div>
                    <div className="mb-4 flex items-center justify-between">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500/20 to-cyan-500/15 text-indigo-400">
                        <feat.icon className="h-5 w-5" />
                      </div>
                      <Badge variant="outline">{feat.tag}</Badge>
                    </div>
                    <h3 className="text-lg font-semibold text-foreground">{feat.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{feat.desc}</p>
                  </div>
                  <button
                    type="button"
                    onClick={handleAnalyzeClick}
                    className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-400 hover:text-indigo-300"
                  >
                    Try in workspace <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </TiltCard>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* Before vs After + Interactive ATS Preview */}
      <section className="py-20">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
          <ScrollReveal>
            <div className="glass-card h-full p-6 sm:p-8">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <Badge variant="emerald" className="mb-2">
                    Truthful Refinement
                  </Badge>
                  <h3 className="text-xl font-bold text-foreground">Before vs. After Bullet Polish</h3>
                </div>
                <div className="flex rounded-xl border border-border bg-white/[0.04] p-1 text-xs">
                  <button
                    type="button"
                    onClick={() => setShowAfter(false)}
                    className={`rounded-lg px-3 py-1.5 font-medium transition ${
                      !showAfter ? "bg-indigo-500 text-white" : "text-muted-foreground"
                    }`}
                  >
                    Before
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAfter(true)}
                    className={`rounded-lg px-3 py-1.5 font-medium transition ${
                      showAfter ? "bg-indigo-500 text-white" : "text-muted-foreground"
                    }`}
                  >
                    After AI
                  </button>
                </div>
              </div>

              <div className="mb-4 flex gap-2">
                {BEFORE_AFTER_EXAMPLES.map((ex, idx) => (
                  <button
                    key={ex.role}
                    type="button"
                    onClick={() => setBeforeAfterIdx(idx)}
                    className={`rounded-lg border px-3 py-1 text-xs font-medium transition ${
                      beforeAfterIdx === idx
                        ? "border-indigo-400/50 bg-indigo-500/15 text-indigo-300"
                        : "border-border text-muted-foreground"
                    }`}
                  >
                    {ex.role}
                  </button>
                ))}
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={`${beforeAfterIdx}-${showAfter}`}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.2 }}
                  className={`glass-panel border p-5 ${
                    showAfter ? "border-emerald-500/35 bg-emerald-500/[0.06]" : "border-amber-500/30 bg-amber-500/[0.05]"
                  }`}
                >
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    {showAfter ? "Improved Version (Grounded & Impact-Focused)" : "Original Draft Bullet"}
                  </p>
                  <p className="text-sm leading-relaxed text-foreground">
                    “{showAfter ? BEFORE_AFTER_EXAMPLES[beforeAfterIdx].after : BEFORE_AFTER_EXAMPLES[beforeAfterIdx].before}”
                  </p>
                  <p className="mt-3 text-xs text-muted-foreground">
                    {BEFORE_AFTER_EXAMPLES[beforeAfterIdx].note}
                  </p>
                </motion.div>
              </AnimatePresence>
            </div>
          </ScrollReveal>

          {/* Interactive ATS Preview */}
          <ScrollReveal delay={0.1}>
            <div className="glass-card h-full p-6 sm:p-8">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <Badge variant="sky" className="mb-2">
                    Interactive ATS Preview
                  </Badge>
                  <h3 className="text-xl font-bold text-foreground">Role-Aware Scoring Breakdown</h3>
                </div>
                <div className="flex gap-1.5 text-xs">
                  {(
                    [
                      ["swe", "SWE"],
                      ["data", "Data"],
                      ["ux", "UI/UX"],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setPreviewRole(id)}
                      className={`rounded-lg border px-2.5 py-1 font-medium transition ${
                        previewRole === id
                          ? "border-sky-400/50 bg-sky-500/15 text-sky-300"
                          : "border-border text-muted-foreground"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
                <CircularGauge score={previewData.score} size={132} strokeWidth={10} label="Est. ATS" />
                <div className="flex-1 space-y-3">
                  <p className="text-sm font-semibold text-foreground">{previewData.title}</p>
                  {previewData.bars.map((b) => (
                    <div key={b.label}>
                      <div className="mb-1 flex justify-between text-xs">
                        <span className="text-muted-foreground">{b.label}</span>
                        <span className="font-semibold text-foreground">{b.pct}%</span>
                      </div>
                      <AnimatedProgressBar value={b.pct} />
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-5 flex flex-wrap gap-2 border-t border-border/60 pt-4">
                {previewData.matched.map((k) => (
                  <Badge key={k} variant="emerald">
                    {k} ✓
                  </Badge>
                ))}
                {previewData.missing.map((k) => (
                  <Badge key={k} variant="amber">
                    Missing: {k}
                  </Badge>
                ))}
              </div>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <ScrollReveal className="mx-auto max-w-2xl text-center">
            <Badge variant="indigo" className="mb-3">
              Transparent Plans
            </Badge>
            <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
              Simple Pricing for Every Stage
            </h2>
            <div className="mt-5 inline-flex items-center gap-3 rounded-full border border-border bg-white/[0.04] p-1 text-xs">
              <button
                type="button"
                onClick={() => setAnnualBilling(false)}
                className={`rounded-full px-4 py-1.5 font-medium transition ${
                  !annualBilling ? "bg-indigo-500 text-white" : "text-muted-foreground"
                }`}
              >
                Monthly
              </button>
              <button
                type="button"
                onClick={() => setAnnualBilling(true)}
                className={`rounded-full px-4 py-1.5 font-medium transition ${
                  annualBilling ? "bg-indigo-500 text-white" : "text-muted-foreground"
                }`}
              >
                Annual (Save 25%)
              </button>
            </div>
          </ScrollReveal>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {[
              {
                name: "Starter",
                price: "$0",
                period: "Free forever",
                desc: "Everything included in Demo Mode & personal workspace.",
                items: [
                  "PDF & DOCX text extraction",
                  "ATS score & section diagnostics",
                  "Resume Builder (4 templates + PDF)",
                  "Kanban Application Tracker",
                ],
                featured: false,
              },
              {
                name: "Pro Companion",
                price: annualBilling ? "$12" : "$16",
                period: "per month",
                desc: "Built for active job seekers running tailored applications.",
                items: [
                  "Unlimited Gemini AI resume & JD analyses",
                  "Unlimited Interview Coach feedback",
                  "Shareable report links with privacy control",
                  "Cloud sync via Supabase Postgres",
                ],
                featured: true,
              },
              {
                name: "University & Teams",
                price: annualBilling ? "$39" : "$49",
                period: "per cohort / mo",
                desc: "For career bootcamps, advisors, and university placement teams.",
                items: [
                  "Advisor review workflows",
                  "Track-wide skill gap benchmarks",
                  "Bulk PDF analysis export",
                  "Dedicated API rate allocation",
                ],
                featured: false,
              },
            ].map((plan) => (
              <ScrollReveal key={plan.name}>
                <div
                  className={`glass-card flex h-full flex-col justify-between p-7 ${
                    plan.featured ? "border-indigo-400/50 ring-1 ring-indigo-500/30" : ""
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-bold text-foreground">{plan.name}</h3>
                      {plan.featured && <Badge variant="indigo">Most Popular</Badge>}
                    </div>
                    <div className="mt-4 flex items-baseline gap-2">
                      <span className="text-4xl font-extrabold text-foreground">{plan.price}</span>
                      <span className="text-xs text-muted-foreground">{plan.period}</span>
                    </div>
                    <p className="mt-2 text-sm text-muted-foreground">{plan.desc}</p>
                    <ul className="mt-6 space-y-2.5 text-sm">
                      {plan.items.map((it) => (
                        <li key={it} className="flex items-start gap-2 text-foreground/90">
                          <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                          <span>{it}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <Link
                    to="/signup"
                    className={`mt-7 block w-full rounded-xl py-2.5 text-center text-sm font-semibold transition ${
                      plan.featured
                        ? "btn-gradient"
                        : "border border-border bg-white/[0.05] hover:bg-white/[0.1]"
                    }`}
                  >
                    Start with {plan.name}
                  </Link>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* Sample Testimonials */}
      <section className="py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <ScrollReveal className="mb-10 text-center">
            <Badge variant="outline" className="mb-3">
              Illustrative Sample Stories
            </Badge>
            <h2 className="font-display text-3xl font-bold tracking-tight">
              Designed Around Real Job-Search Friction
            </h2>
          </ScrollReveal>

          <div className="grid gap-6 md:grid-cols-3">
            {SAMPLE_TESTIMONIALS.map((t) => (
              <ScrollReveal key={t.name}>
                <div className="glass-card flex h-full flex-col justify-between p-6">
                  <p className="text-sm leading-relaxed text-foreground/90">“{t.quote}”</p>
                  <div className="mt-5 flex items-center justify-between border-t border-border/60 pt-4">
                    <div>
                      <p className="text-sm font-semibold text-foreground">{t.name}</p>
                      <p className="text-xs text-muted-foreground">{t.role}</p>
                    </div>
                    <Badge variant="sky">{t.badge}</Badge>
                  </div>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* About / Ethics + FAQ */}
      <section id="about" className="py-20">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-5">
            <Badge variant="emerald" className="mb-3">
              <ShieldCheck className="h-3.5 w-3.5" />
              Truthfulness & Privacy First
            </Badge>
            <h2 className="font-display text-3xl font-bold tracking-tight">
              Built to Amplify Your Real Experience
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
              CareerLens AI never fabricates credentials, companies, or inflated numbers. API keys remain strictly server-side, database tables use Row Level Security (RLS), and shared report links are private by default until you opt in.
            </p>
            <div className="mt-6 space-y-3 text-sm">
              <div className="glass-panel flex items-center gap-3 p-3.5">
                <Briefcase className="h-5 w-5 text-indigo-400" />
                <span>Actionable ATS & JD diagnostics with clear methodology</span>
              </div>
              <div className="glass-panel flex items-center gap-3 p-3.5">
                <ShieldCheck className="h-5 w-5 text-emerald-400" />
                <span>Private-by-default storage & user-controlled sharing</span>
              </div>
            </div>
          </div>

          <div className="space-y-3 lg:col-span-7">
            <h3 className="mb-4 text-lg font-bold text-foreground">Frequently Asked Questions</h3>
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q} className="glass-card overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between px-5 py-4 text-left text-sm font-semibold text-foreground"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="border-t border-border/60 px-5 py-3.5 text-sm text-muted-foreground"
                      >
                        {item.a}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="px-4 pb-20 sm:px-6 lg:px-8">
        <div className="glass-card mx-auto max-w-5xl bg-gradient-to-br from-indigo-500/15 via-blue-500/10 to-violet-500/15 p-8 text-center sm:p-12">
          <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
            Ready to See Your Resume Through an AI Lens?
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-muted-foreground sm:text-base">
            Upload your PDF or DOCX now, explore Demo Mode in one click, and build a sharper path to your next role.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3.5">
            <MagneticButton onClick={handleAnalyzeClick} className="px-6 py-3">
              Analyze My Resume Now
              <ArrowRight className="h-4 w-4" />
            </MagneticButton>
            <Link
              to="/signup"
              className="inline-flex items-center rounded-xl border border-border bg-white/5 px-6 py-3 text-sm font-semibold text-foreground transition hover:bg-white/10"
            >
              Create Free Account
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border/60 py-10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 px-4 text-xs text-muted-foreground sm:flex-row sm:px-6 lg:px-8">
          <BrandLogo showTagline />
          <div className="flex flex-wrap items-center gap-6">
            <a href="#features" className="hover:text-foreground">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-foreground">
              How It Works
            </a>
            <a href="#pricing" className="hover:text-foreground">
              Pricing
            </a>
            <Link to="/login" className="hover:text-foreground">
              Login
            </Link>
            <Link to="/signup" className="hover:text-foreground">
              Get Started
            </Link>
          </div>
          <p>© {new Date().getFullYear()} CareerLens AI. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
