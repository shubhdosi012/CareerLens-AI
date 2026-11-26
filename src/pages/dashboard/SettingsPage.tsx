import React, { useState } from "react";
import { RotateCcw, Save, Shield, Sun, Moon } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useCareerData } from "@/context/CareerDataContext";
import { useToast } from "@/context/ToastContext";
import { Badge } from "@/components/ui/Badge";
import { MagneticButton } from "@/components/motion/MotionPrimitives";
import type { ExperienceLevel } from "@/types/career";

export function SettingsPage() {
  const { user, updateProfile, supabaseReady } = useAuth();
  const { theme, toggleTheme, resetDemoData, aiHealth } = useCareerData();
  const { toast } = useToast();

  const [fullName, setFullName] = useState(user?.fullName || "");
  const [targetRole, setTargetRole] = useState(user?.targetRole || "Software Engineer");
  const [targetIndustry, setTargetIndustry] = useState(user?.targetIndustry || "Technology & SaaS");
  const [experienceLevel, setExperienceLevel] = useState<ExperienceLevel>(
    user?.experienceLevel || "Mid-Level (3-5 yrs)"
  );
  const [publicShareDefault, setPublicShareDefault] = useState(Boolean(user?.publicShareDefault));

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateProfile({
      fullName,
      targetRole,
      targetIndustry,
      experienceLevel,
      publicShareDefault,
    });
    toast({ title: "Profile preferences saved", variant: "success" });
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight">Settings & Profile</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage your target career profile, appearance, privacy defaults, and workspace data.
        </p>
      </div>

      <form onSubmit={handleSave} className="glass-card space-y-4 p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-3">
          <h2 className="text-base font-semibold">Career Profile</h2>
          <div className="flex gap-2">
            <Badge variant={supabaseReady ? "emerald" : "sky"}>
              {supabaseReady ? "Supabase Connected" : "Local Storage Persistence"}
            </Badge>
            <Badge variant={aiHealth.aiConfigured ? "emerald" : "outline"}>
              {aiHealth.aiConfigured ? "Gemini AI Active" : "Demo Heuristic Mode"}
            </Badge>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-muted-foreground">Full Name</label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full rounded-xl border border-border bg-white/[0.04] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-muted-foreground">Email</label>
            <input
              type="email"
              disabled
              value={user?.email || ""}
              className="w-full rounded-xl border border-border bg-white/[0.02] px-3 py-2 text-sm opacity-70"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-muted-foreground">Target Role</label>
            <input
              type="text"
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              className="w-full rounded-xl border border-border bg-white/[0.04] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-muted-foreground">Target Industry</label>
            <input
              type="text"
              value={targetIndustry}
              onChange={(e) => setTargetIndustry(e.target.value)}
              className="w-full rounded-xl border border-border bg-white/[0.04] px-3 py-2 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-muted-foreground">Experience Level</label>
            <select
              value={experienceLevel}
              onChange={(e) => setExperienceLevel(e.target.value as ExperienceLevel)}
              className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
            >
              <option>Student / Fresher</option>
              <option>Junior (1-2 yrs)</option>
              <option>Mid-Level (3-5 yrs)</option>
              <option>Senior (6+ yrs)</option>
              <option>Lead / Principal</option>
            </select>
          </div>
        </div>

        <label className="glass-panel flex cursor-pointer items-center justify-between p-3.5 text-xs">
          <div className="flex items-center gap-2.5">
            <Shield className="h-4 w-4 text-indigo-400" />
            <span>Make newly generated shareable report links public by default</span>
          </div>
          <input
            type="checkbox"
            checked={publicShareDefault}
            onChange={(e) => setPublicShareDefault(e.target.checked)}
            className="h-4 w-4 accent-indigo-500"
          />
        </label>

        <div className="flex justify-end">
          <MagneticButton type="submit">
            <Save className="h-4 w-4" />
            Save Preferences
          </MagneticButton>
        </div>
      </form>

      <div className="glass-card flex flex-wrap items-center justify-between gap-4 p-6">
        <div>
          <h2 className="text-base font-semibold">Appearance & Demo Reset</h2>
          <p className="text-xs text-muted-foreground">
            Switch between Dark Navy and Light theme or restore sample demo data.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={toggleTheme}
            className="inline-flex items-center gap-2 rounded-xl border border-border bg-white/[0.04] px-4 py-2 text-xs font-semibold hover:bg-white/[0.08]"
          >
            {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            {theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
          </button>

          <button
            type="button"
            onClick={() => {
              resetDemoData();
              toast({ title: "Demo workspace reset", variant: "info" });
            }}
            className="inline-flex items-center gap-2 rounded-xl border border-amber-500/35 bg-amber-500/10 px-4 py-2 text-xs font-semibold text-amber-300 hover:bg-amber-500/20"
          >
            <RotateCcw className="h-4 w-4" />
            Reset Demo Data
          </button>
        </div>
      </div>
    </div>
  );
}
