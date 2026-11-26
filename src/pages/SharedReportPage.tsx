import { Link, useParams } from "react-router-dom";
import { ArrowLeft, CheckCircle2, Download, Lock, ShieldCheck } from "lucide-react";
import { useCareerData } from "@/context/CareerDataContext";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { Badge } from "@/components/ui/Badge";
import { CircularGauge, AnimatedProgressBar } from "@/components/motion/MotionPrimitives";
import { exportAnalysisReportPdf } from "@/lib/pdfExport";
import { formatShortDate } from "@/lib/utils";

export function SharedReportPage() {
  const { slug } = useParams<{ slug: string }>();
  const { getAnalysisByShareOrId } = useCareerData();
  const report = slug ? getAnalysisByShareOrId(slug) : undefined;

  if (!report) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center px-4 text-center">
        <BrandLogo className="mb-6" />
        <div className="glass-card max-w-md p-8">
          <h1 className="text-xl font-bold text-foreground">Report not found</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            This shareable link may belong to another browser session or no longer exists.
          </p>
          <Link to="/" className="btn-gradient mt-6 inline-flex">
            Go to CareerLens AI
          </Link>
        </div>
      </div>
    );
  }

  if (!report.isPublic) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center px-4 text-center">
        <BrandLogo className="mb-6" />
        <div className="glass-card max-w-md p-8">
          <Lock className="mx-auto mb-3 h-10 w-10 text-amber-400" />
          <h1 className="text-xl font-bold text-foreground">Private Analysis Report</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            The owner of this report has set its privacy to Private. Enable Public Sharing inside the Resume Analyzer to view it via link.
          </p>
          <Link to="/dashboard/analyzer" className="btn-gradient mt-6 inline-flex">
            Open Resume Analyzer
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <Link to="/" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" />
          Back to CareerLens AI
        </Link>
        <div className="flex items-center gap-2">
          <Badge variant="emerald">
            <ShieldCheck className="h-3.5 w-3.5" />
            Shared Report
          </Badge>
          <button
            type="button"
            onClick={() => exportAnalysisReportPdf(report)}
            className="btn-gradient py-2 text-xs"
          >
            <Download className="h-3.5 w-3.5" />
            Download PDF
          </button>
        </div>
      </div>

      <div className="glass-card space-y-6 p-6 sm:p-8">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Badge variant="indigo" className="mb-2">
              {report.modeLabel}
            </Badge>
            <h1 className="text-2xl font-bold text-foreground">{report.fileName}</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {report.targetRole} • {report.experienceLevel} • {formatShortDate(report.createdAt)}
            </p>
            <p className="mt-3 text-sm text-foreground/90">{report.scoreExplanation}</p>
          </div>
          <CircularGauge score={report.atsScore} />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {report.categoryScores.map((cat) => (
            <div key={cat.category} className="glass-panel p-4">
              <div className="mb-2 flex items-center justify-between text-sm font-semibold">
                <span>{cat.category}</span>
                <span className="text-indigo-400">
                  {cat.score}/{cat.maxScore}
                </span>
              </div>
              <AnimatedProgressBar value={(cat.score / cat.maxScore) * 100} />
              <p className="mt-2 text-xs text-muted-foreground">{cat.summary}</p>
            </div>
          ))}
        </div>

        <div>
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
            Detected & Matching Skills
          </h2>
          <div className="flex flex-wrap gap-2">
            {report.detectedSkills.map((s) => (
              <Badge key={s} variant="sky">
                <CheckCircle2 className="h-3 w-3" />
                {s}
              </Badge>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
