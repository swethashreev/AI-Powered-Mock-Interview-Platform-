import { lazy, Suspense } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { useAuth } from "./context/AuthContext.jsx";
import AppShell from "./components/AppShell.jsx";
const LandingPage = lazy(() => import("./pages/LandingPage.jsx"));
const AuthPage = lazy(() => import("./pages/AuthPage.jsx"));
const DashboardPage = lazy(() => import("./pages/DashboardPage.jsx"));
const InterviewSetupPage = lazy(() => import("./pages/InterviewSetupPage.jsx"));
const InterviewRoomPage = lazy(() => import("./pages/InterviewRoomPage.jsx"));
const ResultsPage = lazy(() => import("./pages/ResultsPage.jsx"));
const AdminPage = lazy(() => import("./pages/AdminPage.jsx"));
const SettingsPage = lazy(() => import("./pages/SettingsPage.jsx"));
const QuestionBankPage = lazy(() => import("./pages/QuestionBankPage.jsx"));
const ResumeAnalyzerPage = lazy(() => import("./pages/ResumeAnalyzerPage.jsx"));
const AnalyticsPage = lazy(() => import("./pages/AnalyticsPage.jsx"));
const RoadmapPage = lazy(() => import("./pages/RoadmapPage.jsx"));

function Protected({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <div className="page-loading"><span className="spinner" />Preparing your workspace…</div>;
  if (!user) return <Navigate to="/auth" replace state={{ from: location.pathname }} />;
  return children;
}

function AppLayout({ children }) {
  return <Protected><AppShell>{children}</AppShell></Protected>;
}

export default function App() {
  return (
    <Suspense fallback={<div className="page-loading"><span className="spinner" />Loading InterviewIQ…</div>}>
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/auth" element={<AuthPage />} />
      <Route path="/dashboard" element={<AppLayout><DashboardPage /></AppLayout>} />
      <Route path="/interview/new" element={<AppLayout><InterviewSetupPage /></AppLayout>} />
      <Route path="/interview/:id" element={<AppLayout><InterviewRoomPage /></AppLayout>} />
      <Route path="/results/:id" element={<AppLayout><ResultsPage /></AppLayout>} />
      <Route path="/admin" element={<AppLayout><AdminPage /></AppLayout>} />
      <Route path="/settings" element={<AppLayout><SettingsPage /></AppLayout>} />
      <Route path="/questions" element={<AppLayout><QuestionBankPage /></AppLayout>} />
      <Route path="/resume" element={<AppLayout><ResumeAnalyzerPage /></AppLayout>} />
      <Route path="/analytics" element={<AppLayout><AnalyticsPage /></AppLayout>} />
      <Route path="/roadmap" element={<AppLayout><RoadmapPage /></AppLayout>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    </Suspense>
  );
}
