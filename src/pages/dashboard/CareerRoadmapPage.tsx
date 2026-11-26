import { CheckCircle2, Circle, Compass, Target } from "lucide-react";
import { useCareerData } from "@/context/CareerDataContext";
import { Badge } from "@/components/ui/Badge";
import { AnimatedProgressBar } from "@/components/motion/MotionPrimitives";

export function CareerRoadmapPage() {
  const { tracks, selectedTrackId, selectTrack, toggleMilestone } = useCareerData();
  const activeTrack = tracks.find((t) => t.id === selectedTrackId) || tracks[0];

  const completedCount = activeTrack.milestones.filter((m) => m.completed).length;
  const pct = Math.round((completedCount / Math.max(1, activeTrack.milestones.length)) * 100);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight">Career Roadmap</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Choose a career track to view sequential skills, weekly learning goals, and milestone progress.
        </p>
      </div>

      {/* 6 Career Track Selector Cards */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {tracks.map((track) => {
          const done = track.milestones.filter((m) => m.completed).length;
          const trackPct = Math.round((done / Math.max(1, track.milestones.length)) * 100);
          const selected = track.id === activeTrack.id;

          return (
            <button
              key={track.id}
              type="button"
              onClick={() => selectTrack(track.id)}
              className={`glass-card p-4 text-left transition ${
                selected
                  ? "border-indigo-400/60 bg-indigo-500/10 ring-1 ring-indigo-500/30"
                  : "hover:border-white/20"
              }`}
            >
              <div className="mb-2 flex items-center justify-between">
                <span className="text-sm font-bold text-foreground">{track.title}</span>
                <Badge variant={selected ? "indigo" : "outline"}>{trackPct}%</Badge>
              </div>
              <p className="line-clamp-2 text-xs text-muted-foreground">{track.tagline}</p>
            </button>
          );
        })}
      </div>

      {/* Active Roadmap Detail */}
      <div className="glass-card p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border/60 pb-5">
          <div>
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <Badge variant="sky">Current Level: {activeTrack.currentLevel}</Badge>
              <Badge variant="emerald">Target: {activeTrack.targetRole}</Badge>
              <Badge variant="outline">~{activeTrack.estimatedWeeks} Weeks</Badge>
            </div>
            <h2 className="text-xl font-bold text-foreground">{activeTrack.title} Learning Sequence</h2>
            <p className="mt-1 text-sm text-muted-foreground">{activeTrack.tagline}</p>
          </div>

          <div className="min-w-[200px]">
            <div className="mb-1.5 flex items-center justify-between text-xs font-semibold">
              <span>Track Progress</span>
              <span className="text-indigo-400">
                {completedCount}/{activeTrack.milestones.length} ({pct}%)
              </span>
            </div>
            <AnimatedProgressBar value={pct} />
          </div>
        </div>

        <div className="my-5">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Core Skills to Master
          </p>
          <div className="flex flex-wrap gap-2">
            {activeTrack.skillsToLearn.map((skill) => (
              <Badge key={skill} variant="indigo">
                <Target className="h-3 w-3" />
                {skill}
              </Badge>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          {activeTrack.milestones.map((m, idx) => (
            <div
              key={m.id}
              onClick={() => toggleMilestone(activeTrack.id, m.id)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  toggleMilestone(activeTrack.id, m.id);
                }
              }}
              className={`glass-panel flex cursor-pointer items-start gap-4 p-4 transition ${
                m.completed ? "border-emerald-500/35 bg-emerald-500/[0.06]" : "hover:border-indigo-400/35"
              }`}
            >
              <div className="mt-0.5 shrink-0">
                {m.completed ? (
                  <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                ) : (
                  <Circle className="h-5 w-5 text-muted-foreground" />
                )}
              </div>

              <div className="flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-indigo-400">
                      0{idx + 1} • {m.weekLabel}
                    </span>
                    <h3
                      className={`text-sm font-semibold ${
                        m.completed ? "line-through text-muted-foreground" : "text-foreground"
                      }`}
                    >
                      {m.title}
                    </h3>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {m.skillsCovered.map((s) => (
                      <Badge key={s} variant="outline">
                        {s}
                      </Badge>
                    ))}
                  </div>
                </div>
                <p className="text-xs text-muted-foreground">
                  <strong className="text-foreground/80">Weekly Goal:</strong> {m.weeklyGoal}
                </p>
                <p className="inline-flex items-center gap-1.5 text-xs text-sky-400">
                  <Compass className="h-3.5 w-3.5" />
                  Deliverable: {m.deliverable}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
