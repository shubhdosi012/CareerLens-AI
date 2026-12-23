import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { isGoogleAuthEnabled, isSupabaseConfigured, supabase } from "@/lib/supabase";
import type { UserProfile } from "@/types/career";

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  supabaseReady: boolean;
  googleAuthReady: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, fullName: string) => Promise<{ needsEmailConfirmation: boolean }>;
  signInWithGoogle: () => Promise<void>;
  signInDemo: () => void;
  sendPasswordReset: (email: string) => Promise<void>;
  signOut: () => Promise<void>;
  updateProfile: (patch: Partial<UserProfile>) => Promise<void>;
}

const LOCAL_SESSION_KEY = "careerlens_auth_session_v1";
const LEGACY_LOCAL_USERS_KEY = "careerlens_local_users_v1";

const DEFAULT_DEMO_USER: UserProfile = {
  id: "demo_user_001",
  email: "aarav.demo@careerlens.ai",
  fullName: "Aarav Mehta (Demo)",
  targetRole: "Senior Frontend Engineer",
  targetIndustry: "Technology & SaaS",
  experienceLevel: "Mid-Level (3-5 yrs)",
  isDemoUser: true,
  publicShareDefault: false,
  onboardingCompleted: true,
};

const AuthContext = createContext<AuthContextValue | null>(null);

function isDemoProfile(value: unknown): value is UserProfile {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const profile = value as Partial<UserProfile>;
  return (
    profile.isDemoUser === true &&
    profile.id === DEFAULT_DEMO_USER.id &&
    typeof profile.email === "string" &&
    typeof profile.fullName === "string"
  );
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const supabaseReady = isSupabaseConfigured();
  const googleAuthReady = isGoogleAuthEnabled();

  useEffect(() => {
    let mounted = true;

    async function init() {
      // Remove accounts created by the former insecure local-password fallback.
      try {
        localStorage.removeItem(LEGACY_LOCAL_USERS_KEY);
      } catch {
        // Storage may be unavailable; authentication still fails closed below.
      }

      if (supabaseReady && supabase) {
        const { data, error } = await supabase.auth.getSession();
        if (error) console.error("Unable to restore Supabase session:", error.message);
        const sessionUser = data.session?.user;
        if (sessionUser && mounted) {
          setUser({
            id: sessionUser.id,
            email: sessionUser.email || "",
            fullName:
              (sessionUser.user_metadata?.full_name as string) ||
              sessionUser.email?.split("@")[0] ||
              "CareerLens Member",
            targetRole: (sessionUser.user_metadata?.target_role as string) || "Software Engineer",
            targetIndustry: (sessionUser.user_metadata?.target_industry as string) || "Technology & SaaS",
            experienceLevel:
              (sessionUser.user_metadata?.experience_level as UserProfile["experienceLevel"]) ||
              "Mid-Level (3-5 yrs)",
            isDemoUser: false,
            publicShareDefault: false,
            onboardingCompleted: true,
          });
          setLoading(false);
          return;
        }
      }

      // Only the fixed sample demo profile may be restored from local storage.
      try {
        const raw = localStorage.getItem(LOCAL_SESSION_KEY);
        if (raw && mounted) {
          const parsed: unknown = JSON.parse(raw);
          if (isDemoProfile(parsed)) {
            setUser(parsed);
          } else {
            localStorage.removeItem(LOCAL_SESSION_KEY);
          }
        }
      } catch {
        try {
          localStorage.removeItem(LOCAL_SESSION_KEY);
        } catch {
          // Ignore unavailable browser storage.
        }
      }
      if (mounted) setLoading(false);
    }

    void init();

    if (supabaseReady && supabase) {
      const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
        if (session?.user) {
          setUser({
            id: session.user.id,
            email: session.user.email || "",
            fullName:
              (session.user.user_metadata?.full_name as string) ||
              session.user.email?.split("@")[0] ||
              "CareerLens Member",
            targetRole: (session.user.user_metadata?.target_role as string) || "Software Engineer",
            targetIndustry: (session.user.user_metadata?.target_industry as string) || "Technology & SaaS",
            experienceLevel: "Mid-Level (3-5 yrs)",
            isDemoUser: false,
            publicShareDefault: false,
            onboardingCompleted: true,
          });
          localStorage.removeItem(LOCAL_SESSION_KEY);
        } else {
          setUser((current) => (current?.isDemoUser ? current : null));
        }
      });
      return () => {
        mounted = false;
        listener.subscription.unsubscribe();
      };
    }

    return () => {
      mounted = false;
    };
  }, [supabaseReady]);

  const signIn = useCallback(
    async (email: string, password: string) => {
      const cleanEmail = email.trim().toLowerCase();
      if (!cleanEmail || !password) throw new Error("Email and password are required.");

      if (!supabaseReady || !supabase) {
        throw new Error(
          "Email and password sign-in is unavailable in this demo deployment. Configure Supabase Auth or use Demo Mode."
        );
      }

      const { error } = await supabase.auth.signInWithPassword({ email: cleanEmail, password });
      if (error) throw new Error(error.message);
    },
    [supabaseReady]
  );

  const signUp = useCallback(
    async (email: string, password: string, fullName: string) => {
      const cleanEmail = email.trim().toLowerCase();
      if (!cleanEmail || password.length < 6 || !fullName.trim()) {
        throw new Error("Please enter your name, a valid email, and a password (6+ characters).");
      }

      if (!supabaseReady || !supabase) {
        throw new Error(
          "Account creation requires Supabase Auth, which is not configured for this demo deployment. Use Demo Mode to explore CareerLens AI."
        );
      }

      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          data: { full_name: fullName.trim() },
        },
      });
      if (error) throw new Error(error.message);
      return { needsEmailConfirmation: !data.session };
    },
    [supabaseReady]
  );

  const signInWithGoogle = useCallback(async () => {
    if (!supabaseReady || !supabase || !googleAuthReady) {
      throw new Error(
        "Google OAuth is not configured in this environment. Set VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY, and VITE_ENABLE_GOOGLE_AUTH=true."
      );
    }
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/dashboard`,
      },
    });
    if (error) throw new Error(error.message);
  }, [googleAuthReady, supabaseReady]);

  const signInDemo = useCallback(() => {
    localStorage.setItem(LOCAL_SESSION_KEY, JSON.stringify(DEFAULT_DEMO_USER));
    setUser(DEFAULT_DEMO_USER);
  }, []);

  const sendPasswordReset = useCallback(
    async (email: string) => {
      const cleanEmail = email.trim().toLowerCase();
      if (!cleanEmail) throw new Error("Please enter your email address.");
      if (!supabaseReady || !supabase) {
        throw new Error("Password reset requires Supabase Auth. Demo Mode does not use personal accounts.");
      }
      const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
        redirectTo: `${window.location.origin}/login`,
      });
      if (error) throw new Error(error.message);
    },
    [supabaseReady]
  );

  const signOut = useCallback(async () => {
    if (supabaseReady && supabase) {
      const { error } = await supabase.auth.signOut();
      if (error) throw new Error(error.message);
    }
    localStorage.removeItem(LOCAL_SESSION_KEY);
    setUser(null);
  }, [supabaseReady]);

  const updateProfile = useCallback(
    async (patch: Partial<UserProfile>) => {
      if (!user) return;
      const next = { ...user, ...patch };
      if (supabaseReady && supabase && !user.isDemoUser) {
        const { error } = await supabase.from("profiles").upsert({
          id: user.id,
          email: user.email,
          full_name: patch.fullName ?? user.fullName,
          target_role: patch.targetRole ?? user.targetRole,
          target_industry: patch.targetIndustry ?? user.targetIndustry,
          experience_level: patch.experienceLevel ?? user.experienceLevel,
          public_share_default: patch.publicShareDefault ?? user.publicShareDefault,
          onboarding_completed: patch.onboardingCompleted ?? user.onboardingCompleted,
        });
        if (error) throw new Error(error.message);
      }
      localStorage.setItem(LOCAL_SESSION_KEY, JSON.stringify(next));
      setUser(next);
    },
    [supabaseReady, user]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        supabaseReady,
        googleAuthReady,
        signIn,
        signUp,
        signInWithGoogle,
        signInDemo,
        sendPasswordReset,
        signOut,
        updateProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
