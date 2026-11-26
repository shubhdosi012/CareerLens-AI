import { useMemo, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  BarChart3,
  Bell,
  Briefcase,
  ChevronLeft,
  ChevronRight,
  Compass,
  FileSearch,
  FileText,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  Search,
  Settings,
  Sparkles,
  Sun,
  Target,
  X,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useCareerData } from "@/context/CareerDataContext";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { Badge } from "@/components/ui/Badge";
import { formatRelativeTime } from "@/lib/utils";

const NAV_ITEMS = [
  { label: "Overview", to: "/dashboard", icon: LayoutDashboard, end: true },
  { label: "Resume Analyzer", to: "/dashboard/analyzer", icon: FileSearch },
  { label: "Job Matcher", to: "/dashboard/job-matcher", icon: Target },
  { label: "Skill Gap Analyzer", to: "/dashboard/skill-gap", icon: Layers },
  { label: "Resume Builder", to: "/dashboard/resume-builder", icon: FileText },
  { label: "Interview Preparation", to: "/dashboard/interview", icon: MessageSquare },
  { label: "Career Roadmap", to: "/dashboard/roadmap", icon: Compass },
  { label: "Application Tracker", to: "/dashboard/applications", icon: Briefcase },
  { label: "Analytics", to: "/dashboard/analytics", icon: BarChart3 },
  { label: "Settings", to: "/dashboard/settings", icon: Settings },
];

export function DashboardLayout() {
  const { user, signOut } = useAuth();
  const {
    theme,
    toggleTheme,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    aiHealth,
    analyses,
    applications,
  } = useCareerData();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const location = useLocation();
  const navigate = useNavigate();

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const pageHits = NAV_ITEMS.filter((n) => n.label.toLowerCase().includes(q)).map((n) => ({
      title: n.label,
      subtitle: "Workspace Page",
      to: n.to,
    }));
    const analysisHits = analyses
      .filter((a) => `${a.fileName} ${a.targetRole}`.toLowerCase().includes(q))
      .slice(0, 3)
      .map((a) => ({
        title: a.fileName,
        subtitle: `ATS ${a.atsScore}/100 • ${a.targetRole}`,
        to: "/dashboard/analyzer",
      }));
    const appHits = applications
      .filter((a) => `${a.companyName} ${a.roleTitle}`.toLowerCase().includes(q))
      .slice(0, 3)
      .map((a) => ({
        title: `${a.companyName} — ${a.roleTitle}`,
        subtitle: `Status: ${a.status}`,
        to: "/dashboard/applications",
      }));

    return [...pageHits, ...analysisHits, ...appHits].slice(0, 6);
  }, [searchQuery, analyses, applications]);

  const handleLogout = async () => {
    await signOut();
    navigate("/");
  };

  return (
    <div className="flex min-h-screen text-foreground">
      {/* Desktop Collapsible Sidebar */}
      <motion.aside
        animate={{ width: collapsed ? 82 : 262 }}
        transition={{ duration: 0.24, ease: "easeInOut" }}
        className="sticky top-0 hidden h-screen shrink-0 flex-col border-r border-border/70 bg-background/80 backdrop-blur-xl lg:flex"
      >
        <div className="flex h-16 items-center justify-between border-b border-border/60 px-4">
          <Link to="/" className="overflow-hidden">
            {collapsed ? (
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-500 text-white">
                <Sparkles className="h-4.5 w-4.5" />
              </div>
            ) : (
              <BrandLogo />
            )}
          </Link>
          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="rounded-lg border border-border/70 p-1.5 text-muted-foreground transition hover:bg-white/5 hover:text-foreground"
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Dashboard navigation">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              title={collapsed ? item.label : undefined}
              className={({ isActive }) =>
                `group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
                  isActive
                    ? "bg-gradient-to-r from-indigo-500/20 via-blue-500/15 to-transparent text-indigo-400 border border-indigo-400/25 shadow-sm"
                    : "text-muted-foreground hover:bg-white/[0.05] hover:text-foreground border border-transparent"
                }`
              }
            >
              <item.icon className="h-4.5 w-4.5 shrink-0" />
              {!collapsed && <span className="truncate">{item.label}</span>}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-border/60 p-3">
          {!collapsed && (
            <div className="glass-panel mb-2 p-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-foreground">AI Engine</span>
                <Badge variant={aiHealth.aiConfigured ? "emerald" : "sky"}>
                  {aiHealth.aiConfigured ? "Live Gemini" : "Demo Mode"}
                </Badge>
              </div>
              <p className="mt-1 truncate text-[11px] text-muted-foreground">{aiHealth.model}</p>
            </div>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-muted-foreground transition hover:bg-rose-500/10 hover:text-rose-400"
          >
            <LogOut className="h-4.5 w-4.5 shrink-0" />
            {!collapsed && <span>Sign Out</span>}
          </button>
        </div>
      </motion.aside>

      {/* Mobile Sidebar Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            />
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: "spring", damping: 28, stiffness: 260 }}
              className="fixed inset-y-0 left-0 flex w-72 flex-col border-r border-border bg-background p-4"
            >
              <div className="mb-4 flex items-center justify-between">
                <BrandLogo />
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close menu"
                  className="rounded-lg p-1.5 text-muted-foreground hover:text-foreground"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <nav className="flex-1 space-y-1 overflow-y-auto">
                {NAV_ITEMS.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium ${
                        isActive
                          ? "bg-indigo-500/15 text-indigo-400"
                          : "text-muted-foreground hover:bg-white/5 hover:text-foreground"
                      }`
                    }
                  >
                    <item.icon className="h-4.5 w-4.5" />
                    <span>{item.label}</span>
                  </NavLink>
                ))}
              </nav>
              <button
                type="button"
                onClick={handleLogout}
                className="mt-3 flex items-center gap-2 rounded-xl border border-border px-3 py-2 text-sm text-rose-400"
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </button>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-border/60 bg-background/75 px-4 backdrop-blur-xl sm:px-6">
          <div className="flex flex-1 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open sidebar"
              className="rounded-xl border border-border p-2 text-foreground lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            {/* Quick Search */}
            <div className="relative w-full max-w-md">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search tools, analyses, or job applications..."
                aria-label="Search workspace"
                className="w-full rounded-xl border border-border/80 bg-white/[0.04] pl-9 pr-3 py-2 text-xs sm:text-sm text-foreground placeholder:text-muted-foreground focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/25"
              />
              {searchResults.length > 0 && (
                <div className="glass-card absolute left-0 right-0 top-11 z-50 divide-y divide-border/50 p-1.5">
                  {searchResults.map((res, idx) => (
                    <button
                      key={`${res.title}-${idx}`}
                      type="button"
                      onClick={() => {
                        setSearchQuery("");
                        navigate(res.to);
                      }}
                      className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs transition hover:bg-white/[0.06]"
                    >
                      <span className="font-semibold text-foreground">{res.title}</span>
                      <span className="text-muted-foreground">{res.subtitle}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {user?.isDemoUser && (
              <Badge variant="sky" className="hidden sm:inline-flex">
                Demo Workspace
              </Badge>
            )}

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle dark or light theme"
              className="rounded-xl border border-border/80 bg-white/[0.04] p-2 text-muted-foreground transition hover:text-foreground"
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {/* Notification Center */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((v) => !v);
                  setProfileOpen(false);
                }}
                aria-label="Notifications"
                className="relative rounded-xl border border-border/80 bg-white/[0.04] p-2 text-muted-foreground transition hover:text-foreground"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-indigo-500 text-[10px] font-bold text-white">
                    {unreadCount}
                  </span>
                )}
              </button>

              <AnimatePresence>
                {notifOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 8 }}
                    className="glass-card absolute right-0 top-12 z-50 w-80 p-3"
                  >
                    <div className="mb-2 flex items-center justify-between px-1">
                      <span className="text-xs font-semibold text-foreground">Notifications</span>
                      <button
                        type="button"
                        onClick={markAllNotificationsRead}
                        className="text-[11px] font-medium text-indigo-400 hover:text-indigo-300"
                      >
                        Mark all read
                      </button>
                    </div>
                    <div className="max-h-72 space-y-2 overflow-y-auto">
                      {notifications.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            markNotificationRead(n.id);
                            setNotifOpen(false);
                            if (n.actionUrl) navigate(n.actionUrl);
                          }}
                          className={`w-full rounded-xl border p-2.5 text-left transition ${
                            n.isRead
                              ? "border-transparent bg-white/[0.02] opacity-75"
                              : "border-indigo-400/25 bg-indigo-500/10"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-foreground">{n.title}</span>
                            <span className="text-[10px] text-muted-foreground">
                              {formatRelativeTime(n.createdAt)}
                            </span>
                          </div>
                          <p className="mt-1 text-[11px] text-muted-foreground">{n.description}</p>
                        </button>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Profile Menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((v) => !v);
                  setNotifOpen(false);
                }}
                className="flex items-center gap-2 rounded-xl border border-border/80 bg-white/[0.04] px-2.5 py-1.5 text-left transition hover:bg-white/[0.08]"
              >
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-cyan-500 text-xs font-bold text-white">
                  {(user?.fullName || "U").slice(0, 2).toUpperCase()}
                </div>
                <div className="hidden text-left sm:block">
                  <p className="max-w-[115px] truncate text-xs font-semibold text-foreground">
                    {user?.fullName || "Member"}
                  </p>
                  <p className="max-w-[115px] truncate text-[10px] text-muted-foreground">
                    {user?.targetRole}
                  </p>
                </div>
              </button>

              <AnimatePresence>
                {profileOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 8 }}
                    className="glass-card absolute right-0 top-12 z-50 w-56 p-2 text-xs"
                  >
                    <div className="border-b border-border/60 px-2.5 py-2">
                      <p className="font-semibold text-foreground">{user?.fullName}</p>
                      <p className="truncate text-muted-foreground">{user?.email}</p>
                    </div>
                    <Link
                      to="/dashboard/settings"
                      onClick={() => setProfileOpen(false)}
                      className="mt-1 flex items-center gap-2 rounded-lg px-2.5 py-2 text-foreground hover:bg-white/[0.06]"
                    >
                      <Settings className="h-3.5 w-3.5" />
                      Profile & Settings
                    </Link>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-rose-400 hover:bg-rose-500/10"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      Sign Out
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>

        {/* Route Outlet with Smooth Page Transitions */}
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22 }}
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
