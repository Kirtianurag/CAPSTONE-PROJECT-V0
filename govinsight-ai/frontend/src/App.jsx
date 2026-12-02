import React, { Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import { FeedbackProvider } from './context/FeedbackContext.jsx';
import ProtectedRoute from './components/auth/ProtectedRoute.jsx';

import LandingPage from './pages/LandingPage.jsx';

import RiskMapPage from './pages/map/RiskMapPage.jsx';

// Lazy-loaded pages
const LoginPage = lazy(() => import('./pages/LoginPage.jsx'));
const SignUpPage = lazy(() => import('./pages/SignUpPage.jsx'));
const AdminDashboard = lazy(() => import('./pages/dashboard/AdminDashboard.jsx'));
const OfficerDashboard = lazy(() => import('./pages/dashboard/OfficerDashboard.jsx'));
const InvestigatorDashboard = lazy(() => import('./pages/dashboard/InvestigatorDashboard.jsx'));
const AuditorDashboard = lazy(() => import('./pages/dashboard/AuditorDashboard.jsx'));
const VendorDashboard = lazy(() => import('./pages/dashboard/VendorDashboard.jsx'));
const TransparencyPortal = lazy(() => import('./pages/TransparencyPortal.jsx'));
const ProjectList = lazy(() => import('./pages/projects/ProjectList.jsx'));
const ProjectDetail = lazy(() => import('./pages/projects/ProjectDetail.jsx'));
const ProjectForm = lazy(() => import('./pages/projects/ProjectForm.jsx'));
const InvestigationList = lazy(() => import('./pages/investigations/InvestigationList.jsx'));
const InvestigationDetail = lazy(() => import('./pages/investigations/InvestigationDetail.jsx'));
const AnalyticsPage = lazy(() => import('./pages/analytics/AnalyticsPage.jsx'));
const NotificationCenter = lazy(() => import('./pages/notifications/NotificationCenter.jsx'));
const AuditLogPage = lazy(() => import('./pages/audit/AuditLogPage.jsx'));
const UserManagement = lazy(() => import('./pages/users/UserManagement.jsx'));
const AlertsPage = lazy(() => import('./pages/alerts/AlertsPage.jsx'));
const VendorPage = lazy(() => import('./pages/vendors/VendorPage.jsx'));
const DocumentPage = lazy(() => import('./pages/documents/DocumentPage.jsx'));
const ReportsPage = lazy(() => import('./pages/reports/ReportsPage.jsx'));
const SettingsPage = lazy(() => import('./pages/settings/SettingsPage.jsx'));
const NotFound = lazy(() => import('./pages/NotFound.jsx'));

function PageFallback() {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4">
      <div className="relative">
        <div className="w-12 h-12 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin" />
      </div>
      <p className="mt-4 text-xs font-semibold tracking-wider uppercase text-slate-500 animate-pulse">
        Loading GovInsight AI...
      </p>
    </div>
  );
}

function App() {
  return (
    <Router>
      <FeedbackProvider>
        <AuthProvider>
          <Suspense fallback={<PageFallback />}>
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignUpPage />} />
            <Route path="/register" element={<SignUpPage />} />
            <Route path="/transparency" element={<TransparencyPortal />} />

            {/* Protected Dashboards */}
            <Route path="/dashboard/admin" element={
              <ProtectedRoute roles={['admin']}>
                <AdminDashboard />
              </ProtectedRoute>
            } />
            <Route path="/dashboard/officer" element={
              <ProtectedRoute roles={['officer']}>
                <OfficerDashboard />
              </ProtectedRoute>
            } />
            <Route path="/dashboard/investigator" element={
              <ProtectedRoute roles={['admin', 'investigator']}>
                <InvestigatorDashboard />
              </ProtectedRoute>
            } />
            <Route path="/dashboard/auditor" element={
              <ProtectedRoute roles={['auditor']}>
                <AuditorDashboard />
              </ProtectedRoute>
            } />
            <Route path="/dashboard/vendor" element={
              <ProtectedRoute roles={['vendor']}>
                <VendorDashboard />
              </ProtectedRoute>
            } />

            {/* Protected Feature Pages */}
            <Route path="/projects" element={
              <ProtectedRoute roles={['admin', 'officer', 'auditor', 'vendor']}>
                <ProjectList />
              </ProtectedRoute>
            } />
            <Route path="/projects/new" element={
              <ProtectedRoute roles={['admin', 'officer']}>
                <ProjectForm />
              </ProtectedRoute>
            } />
            <Route path="/projects/:id" element={
              <ProtectedRoute roles={['admin', 'officer', 'auditor', 'investigator', 'vendor']}>
                <ProjectDetail />
              </ProtectedRoute>
            } />
            <Route path="/projects/:id/edit" element={
              <ProtectedRoute roles={['admin', 'officer']}>
                <ProjectForm />
              </ProtectedRoute>
            } />
            <Route path="/investigations" element={
              <ProtectedRoute roles={['admin', 'officer', 'investigator']}>
                <InvestigationList />
              </ProtectedRoute>
            } />
            <Route path="/investigations/:id" element={
              <ProtectedRoute roles={['admin', 'officer', 'investigator']}>
                <InvestigationDetail />
              </ProtectedRoute>
            } />
            <Route path="/analytics" element={
              <ProtectedRoute roles={['admin', 'auditor']}>
                <AnalyticsPage />
              </ProtectedRoute>
            } />
            <Route path="/risk-map" element={
              <ProtectedRoute roles={['admin', 'officer', 'auditor']}>
                <RiskMapPage />
              </ProtectedRoute>
            } />
            <Route path="/notifications" element={
              <ProtectedRoute roles={['admin', 'officer', 'investigator', 'auditor', 'vendor']}>
                <NotificationCenter />
              </ProtectedRoute>
            } />
            <Route path="/audit-logs" element={
              <ProtectedRoute roles={['admin', 'auditor']}>
                <AuditLogPage />
              </ProtectedRoute>
            } />
            <Route path="/users" element={
              <ProtectedRoute roles={['admin']}>
                <UserManagement />
              </ProtectedRoute>
            } />

            <Route path="/dashboard" element={<Navigate to="/dashboard/admin" replace />} />
            <Route path="/alerts" element={
              <ProtectedRoute roles={['admin', 'officer', 'investigator', 'auditor']}>
                <AlertsPage />
              </ProtectedRoute>
            } />
            <Route path="/vendors" element={
              <ProtectedRoute roles={['admin', 'officer']}>
                <VendorPage />
              </ProtectedRoute>
            } />
            <Route path="/documents" element={
              <ProtectedRoute roles={['admin', 'officer', 'investigator', 'auditor', 'vendor']}>
                <DocumentPage />
              </ProtectedRoute>
            } />
            <Route path="/reports" element={
              <ProtectedRoute roles={['admin', 'officer', 'investigator', 'auditor']}>
                <ReportsPage />
              </ProtectedRoute>
            } />
            <Route path="/settings" element={
              <ProtectedRoute roles={['admin']}>
                <SettingsPage />
              </ProtectedRoute>
            } />

            {/* Catch-all */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </AuthProvider>
      </FeedbackProvider>
    </Router>
  );
}

export default App;
