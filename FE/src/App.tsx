import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import AppShell from './components/layout/AppShell'
import AuthLayout from './components/layout/AuthLayout'
import PublicLayout from './components/layout/PublicLayout'
import SettingsLayout from './components/layout/SettingsLayout'
import PlaceholderPage from './components/PlaceholderPage'
import AuthProvider from './features/auth/AuthProvider'
import { GuestOnly, RequireAuth } from './features/auth/RouteGuards'
import { navItems } from './lib/nav'
import DashboardPage from './pages/DashboardPage'
import ForgotPasswordPage from './pages/ForgotPasswordPage'
import LandingPage from './pages/LandingPage'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import UiKitPage from './pages/UiKitPage'
import DataPrivacySettings from './pages/settings/DataPrivacySettings'
import NotificationSettings from './pages/settings/NotificationSettings'
import PreferencesSettings from './pages/settings/PreferencesSettings'
import ProfileSettings from './pages/settings/ProfileSettings'
import VoiceAiSettings from './pages/settings/VoiceAiSettings'
import AccountsPage from './pages/AccountsPage'
import TransactionsPage from './pages/TransactionsPage'
import DebtsPage from './pages/DebtsPage'
import BudgetsPage from './pages/BudgetsPage'
import ResetPasswordPage from './pages/ResetPasswordPage'

// Screens that are already built have their own route below.
const builtPaths = ['/dashboard', '/settings', '/accounts', '/transactions', '/debts', '/budgets']

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public marketing page: header and footer */}
          <Route element={<PublicLayout />}>
            <Route index element={<LandingPage />} />
          </Route>
          <Route path="/reset-password" element={<ResetPasswordPage />} />

          {/* Sign-in pages: only for people who are signed out */}
          <Route element={<GuestOnly />}>
            <Route element={<AuthLayout />}>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
             
            </Route>
          </Route>

          {/* The app: only for signed-in people */}
          <Route element={<RequireAuth />}>
            <Route element={<AppShell />}>
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/accounts" element={<AccountsPage />} />
              <Route path="/debts" element={<DebtsPage />} />
              <Route path="/transactions" element={<TransactionsPage />} />
               <Route path="/budgets" element={<BudgetsPage />} />
              <Route path="/settings" element={<SettingsLayout />}>
                <Route index element={<Navigate to="profile" replace />} />
                <Route path="profile" element={<ProfileSettings />} />
                <Route path="preferences" element={<PreferencesSettings />} />
                <Route path="notifications" element={<NotificationSettings />} />
                <Route path="voice-ai" element={<VoiceAiSettings />} />
                <Route path="data" element={<DataPrivacySettings />} />
                
              </Route>

            {navItems
  .filter((item) => !builtPaths.includes(item.to))
  .map((item) => (
    <Route
      key={item.to}
      path={item.to}
      element={<PlaceholderPage title={item.label} description={item.description} />}
    />
  ))}

              {/* Developer-only preview, not in the navigation */}
              <Route path="/ui-kit" element={<UiKitPage />} />
              <Route
                path="*"
                element={
                  <PlaceholderPage
                    title="Page not found"
                    description="That address doesn't exist in WhisperSpend AI."
                  />
                }
              />
            </Route>
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}