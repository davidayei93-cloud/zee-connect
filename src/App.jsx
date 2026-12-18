import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import ErrorBoundary from './components/ErrorBoundary';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';

import HomePage from './pages/HomePage';
import OpportunitiesPage from './pages/OpportunitiesPage';
import OpportunityDetailPage from './pages/OpportunityDetailPage';
import MentorsPage from './pages/MentorsPage';
import OrganisationsPage from './pages/OrganisationsPage';
import HowItWorksPage from './pages/HowItWorksPage';
import VerifyCertificatePage from './pages/VerifyCertificatePage';
import {
  LoginPage,
  RegisterPage,
  ForgotPasswordPage,
  ResetPasswordPage,
  VerifyEmailPage,
  OnboardingPage,
} from './pages/AuthPages';

import TalentDashboard from './pages/dashboards/TalentDashboard';
import OrganisationDashboard from './pages/dashboards/OrganisationDashboard';
import MentorDashboard from './pages/dashboards/MentorDashboard';
import AdminDashboard from './pages/dashboards/AdminDashboard';
import InternshipWorkspacePage from './pages/InternshipWorkspacePage';

export default function App() {
  const configuredBase =
    import.meta.env.BASE_URL && import.meta.env.BASE_URL !== '/'
      ? import.meta.env.BASE_URL.replace(/\/$/, '')
      : '';
  const routerBase =
    configuredBase &&
    typeof window !== 'undefined' &&
    window.location.pathname.toLowerCase().startsWith(configuredBase.toLowerCase())
      ? window.location.pathname.slice(0, configuredBase.length)
      : configuredBase || '/';

  return (
    <ErrorBoundary>
      <AuthProvider>
        <BrowserRouter basename={routerBase}>
          <Routes>
            {/* Public Website */}
            <Route path="/" element={<HomePage />} />
            <Route path="/opportunities" element={<OpportunitiesPage />} />
            <Route path="/opportunities/:id" element={<OpportunityDetailPage />} />
            <Route path="/mentors" element={<MentorsPage />} />
            <Route path="/organisations" element={<OrganisationsPage />} />
            <Route path="/how-it-works" element={<HowItWorksPage />} />
            <Route path="/verify" element={<VerifyCertificatePage />} />
            <Route path="/verify/:certificateId" element={<VerifyCertificatePage />} />

            {/* Auth & Onboarding */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route path="/verify-email" element={<VerifyEmailPage />} />
            <Route path="/onboarding" element={<OnboardingPage />} />

            {/* Protected Role Dashboards */}
            <Route
              path="/dashboard/talent"
              element={
                <ProtectedRoute allowedRoles={['talent']}>
                  <TalentDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/organisation"
              element={
                <ProtectedRoute allowedRoles={['organisation']}>
                  <OrganisationDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/mentor"
              element={
                <ProtectedRoute allowedRoles={['mentor']}>
                  <MentorDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/admin"
              element={
                <ProtectedRoute requireAdmin={true}>
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />

            {/* Internship Workspace */}
            <Route
              path="/workspace/:participantId"
              element={
                <ProtectedRoute allowedRoles={['talent', 'organisation', 'admin']}>
                  <InternshipWorkspacePage />
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ErrorBoundary>
  );
}
