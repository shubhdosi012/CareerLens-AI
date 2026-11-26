import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { MotionConfig } from "framer-motion";
import { AuthProvider } from "@/context/AuthContext";
import { ToastProvider } from "@/context/ToastContext";
import { CareerDataProvider } from "@/context/CareerDataContext";
import { CustomCursor } from "@/components/motion/CustomCursor";
import { AmbientBackground } from "@/components/motion/AmbientBackground";
import { CareerMentorChat } from "@/components/mentor/CareerMentorChat";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { LandingPage } from "@/pages/LandingPage";
import { LoginPage } from "@/pages/auth/LoginPage";
import { SignupPage } from "@/pages/auth/SignupPage";
import { ForgotPasswordPage } from "@/pages/auth/ForgotPasswordPage";
import { SharedReportPage } from "@/pages/SharedReportPage";
import { OverviewPage } from "@/pages/dashboard/OverviewPage";
import { ResumeAnalyzerPage } from "@/pages/dashboard/ResumeAnalyzerPage";
import { JobMatcherPage } from "@/pages/dashboard/JobMatcherPage";
import { SkillGapPage } from "@/pages/dashboard/SkillGapPage";
import { ResumeBuilderPage } from "@/pages/dashboard/ResumeBuilderPage";
import { InterviewPrepPage } from "@/pages/dashboard/InterviewPrepPage";
import { CareerRoadmapPage } from "@/pages/dashboard/CareerRoadmapPage";
import { ApplicationTrackerPage } from "@/pages/dashboard/ApplicationTrackerPage";
import { AnalyticsPage } from "@/pages/dashboard/AnalyticsPage";
import { SettingsPage } from "@/pages/dashboard/SettingsPage";

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ToastProvider>
        <AuthProvider>
          <CareerDataProvider>
            <BrowserRouter>
              <AmbientBackground />
              <CustomCursor />
              <Routes>
                <Route path="/" element={<LandingPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/signup" element={<SignupPage />} />
                <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                <Route path="/share/:slug" element={<SharedReportPage />} />

                <Route
                  path="/dashboard"
                  element={
                    <ProtectedRoute>
                      <DashboardLayout />
                    </ProtectedRoute>
                  }
                >
                  <Route index element={<OverviewPage />} />
                  <Route path="analyzer" element={<ResumeAnalyzerPage />} />
                  <Route path="job-matcher" element={<JobMatcherPage />} />
                  <Route path="skill-gap" element={<SkillGapPage />} />
                  <Route path="resume-builder" element={<ResumeBuilderPage />} />
                  <Route path="interview" element={<InterviewPrepPage />} />
                  <Route path="roadmap" element={<CareerRoadmapPage />} />
                  <Route path="applications" element={<ApplicationTrackerPage />} />
                  <Route path="analytics" element={<AnalyticsPage />} />
                  <Route path="settings" element={<SettingsPage />} />
                </Route>

                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
              <CareerMentorChat />
            </BrowserRouter>
          </CareerDataProvider>
        </AuthProvider>
      </ToastProvider>
    </MotionConfig>
  );
}

export default App;
