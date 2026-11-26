import React, { useMemo, useState } from "react";
import { ExternalLink, Plus, Search, Trash2, X } from "lucide-react";
import { useCareerData } from "@/context/CareerDataContext";
import { useToast } from "@/context/ToastContext";
import { Badge } from "@/components/ui/Badge";
import { MagneticButton } from "@/components/motion/MotionPrimitives";
import type { ApplicationStatus } from "@/types/career";

const COLUMNS: ApplicationStatus[] = [
  "Wishlist",
  "Applied",
  "Assessment",
  "Interview",
  "Offer",
  "Rejected",
];

export function ApplicationTrackerPage() {
  const { applications, addApplication, updateApplicationStatus, deleteApplication } =
    useCareerData();
  const { toast } = useToast();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"All" | ApplicationStatus>("All");
  const [modalOpen, setModalOpen] = useState(false);

  const [companyName, setCompanyName] = useState("");
  const [roleTitle, setRoleTitle] = useState("");
  const [status, setStatus] = useState<ApplicationStatus>("Applied");
  const [appliedDate, setAppliedDate] = useState(new Date().toISOString().slice(0, 10));
  const [jobLink, setJobLink] = useState("");
  const [location, setLocation] = useState("Remote");
  const [salaryRange, setSalaryRange] = useState("");
  const [notes, setNotes] = useState("");

  const filteredApps = useMemo(() => {
    const q = search.trim().toLowerCase();
    return applications.filter((a) => {
      if (statusFilter !== "All" && a.status !== statusFilter) return false;
      if (q && !`${a.companyName} ${a.roleTitle} ${a.notes}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [applications, search, statusFilter]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyName.trim() || !roleTitle.trim()) return;
    addApplication({
      companyName: companyName.trim(),
      roleTitle: roleTitle.trim(),
      status,
      appliedDate,
      jobLink: jobLink.trim(),
      location: location.trim(),
      salaryRange: salaryRange.trim(),
      notes: notes.trim(),
    });
    toast({ title: "Application added", description: `${companyName} — ${roleTitle}`, variant: "success" });
    setCompanyName("");
    setRoleTitle("");
    setJobLink("");
    setNotes("");
    setSalaryRange("");
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">Job Application Tracker</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage applications across Wishlist, Applied, Assessment, Interview, Offer, and Rejected stages.
          </p>
        </div>

        <MagneticButton onClick={() => setModalOpen(true)}>
          <Plus className="h-4 w-4" />
          Add Application
        </MagneticButton>
      </div>

      {/* Application Statistics */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {COLUMNS.map((col) => {
          const count = applications.filter((a) => a.status === col).length;
          return (
            <div key={col} className="glass-card p-3.5 text-center">
              <p className="text-xs font-medium text-muted-foreground">{col}</p>
              <p className="mt-1 text-2xl font-bold text-foreground">{count}</p>
            </div>
          );
        })}
      </div>

      {/* Search & Filter */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by company, role, or notes..."
            className="w-full rounded-xl border border-border bg-white/[0.04] pl-9 pr-3 py-2 text-xs sm:text-sm"
          />
        </div>
        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as "All" | ApplicationStatus)}
          className="rounded-xl border border-border bg-background px-3 py-2 text-xs font-medium"
        >
          <option value="All">All Statuses</option>
          {COLUMNS.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      {/* Kanban Columns */}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {COLUMNS.filter((col) => statusFilter === "All" || statusFilter === col).map((col) => {
          const items = filteredApps.filter((a) => a.status === col);
          return (
            <div
              key={col}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                const appId = e.dataTransfer.getData("text/plain");
                if (appId) updateApplicationStatus(appId, col);
              }}
              className="glass-card flex min-h-[16rem] flex-col p-4"
            >
              <div className="mb-3 flex items-center justify-between border-b border-border/60 pb-2.5">
                <h2 className="text-sm font-bold text-foreground">{col}</h2>
                <Badge variant="outline">{items.length}</Badge>
              </div>

              <div className="flex-1 space-y-3">
                {items.length === 0 ? (
                  <p className="py-8 text-center text-xs text-muted-foreground">
                    Drag a card here or add a role.
                  </p>
                ) : (
                  items.map((app) => (
                    <div
                      key={app.id}
                      draggable
                      onDragStart={(e) => e.dataTransfer.setData("text/plain", app.id)}
                      className="glass-panel cursor-grab space-y-2 p-3.5 transition hover:border-indigo-400/40 active:cursor-grabbing"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold text-foreground">{app.companyName}</p>
                          <p className="text-xs text-indigo-300">{app.roleTitle}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => deleteApplication(app.id)}
                          aria-label={`Delete ${app.companyName}`}
                          className="rounded p-1 text-muted-foreground hover:text-rose-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="flex flex-wrap gap-2 text-[11px] text-muted-foreground">
                        <span>{app.appliedDate}</span>
                        {app.location && <span>• {app.location}</span>}
                        {app.salaryRange && <span>• {app.salaryRange}</span>}
                      </div>

                      {app.notes && <p className="text-xs text-muted-foreground">{app.notes}</p>}

                      <div className="flex items-center justify-between gap-2 pt-1">
                        <select
                          aria-label={`Update status for ${app.companyName}`}
                          value={app.status}
                          onChange={(e) =>
                            updateApplicationStatus(app.id, e.target.value as ApplicationStatus)
                          }
                          className="rounded-lg border border-border bg-background px-2 py-1 text-[11px] font-medium"
                        >
                          {COLUMNS.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>

                        {app.jobLink && (
                          <a
                            href={app.jobLink}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] text-indigo-400 hover:underline"
                          >
                            Posting <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Add Application Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="glass-card w-full max-w-lg p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold text-foreground">Add Job Application</h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
                className="rounded-lg p-1 text-muted-foreground hover:text-foreground"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleAdd} className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">Company</label>
                  <input
                    type="text"
                    required
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="e.g. Stripe"
                    className="w-full rounded-xl border border-border bg-white/[0.04] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">Role</label>
                  <input
                    type="text"
                    required
                    value={roleTitle}
                    onChange={(e) => setRoleTitle(e.target.value)}
                    placeholder="e.g. Frontend Engineer"
                    className="w-full rounded-xl border border-border bg-white/[0.04] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">Stage</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as ApplicationStatus)}
                    className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                  >
                    {COLUMNS.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">Date</label>
                  <input
                    type="date"
                    value={appliedDate}
                    onChange={(e) => setAppliedDate(e.target.value)}
                    className="w-full rounded-xl border border-border bg-white/[0.04] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">Location</label>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="w-full rounded-xl border border-border bg-white/[0.04] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">Salary Range</label>
                  <input
                    type="text"
                    value={salaryRange}
                    onChange={(e) => setSalaryRange(e.target.value)}
                    placeholder="$140k – $170k"
                    className="w-full rounded-xl border border-border bg-white/[0.04] px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-muted-foreground">Job Link</label>
                <input
                  type="url"
                  value={jobLink}
                  onChange={(e) => setJobLink(e.target.value)}
                  placeholder="https://..."
                  className="w-full rounded-xl border border-border bg-white/[0.04] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-muted-foreground">Notes</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Referral contact, tailored resume version, next step..."
                  className="w-full rounded-xl border border-border bg-white/[0.04] p-2.5 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-border px-4 py-2 text-xs font-semibold"
                >
                  Cancel
                </button>
                <MagneticButton type="submit">Save Application</MagneticButton>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
