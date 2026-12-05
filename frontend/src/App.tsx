import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './hooks/useAuth';
import { AppLayout } from './layouts/AppLayout';
import { AlgorithmComparisonPage } from './pages/AlgorithmComparisonPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { ContainerSetupPage } from './pages/ContainerSetupPage';
import { DashboardPage } from './pages/DashboardPage';
import { LoginPage } from './pages/LoginPage';
import { ObjectManagerPage } from './pages/ObjectManagerPage';
import { ProjectsPage } from './pages/ProjectsPage';
import { RegisterPage } from './pages/RegisterPage';
import { SettingsPage } from './pages/SettingsPage';
import { Workspace3DPage } from './pages/Workspace3DPage';

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          <Route element={<AppLayout />}>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/projects" element={<ProjectsPage />} />
            <Route path="/containers" element={<ContainerSetupPage />} />
            <Route path="/objects" element={<ObjectManagerPage />} />
            <Route path="/workspace" element={<Workspace3DPage />} />
            <Route path="/algorithms" element={<AlgorithmComparisonPage />} />
            <Route path="/analytics" element={<AnalyticsPage />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
