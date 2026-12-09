import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { LanguageProvider } from './contexts/LanguageContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { LoginPage } from './pages/LoginPage';
import { AdminLoginPage } from './pages/AdminLoginPage';
import { AdminDashboard } from './pages/AdminDashboard';
import { StudentHome } from './pages/StudentHome';
import { HackathonDetail } from './pages/HackathonDetail';
import { SavedHackathons } from './pages/SavedHackathons';
import { ProfilePage } from './pages/ProfilePage';
import { CodeCursor } from './components/CodeCursor';

export function App() {
  return (
    <ThemeProvider>
      <LanguageProvider>
      <AuthProvider>
        <CodeCursor />
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/admin/login" element={<AdminLoginPage />} />
          <Route element={<ProtectedRoute />}>
            <Route path="/" element={<StudentHome />} />
            <Route path="/hackathon/:id" element={<HackathonDetail />} />
            <Route path="/saved" element={<SavedHackathons />} />
            <Route path="/profile" element={<ProfilePage />} />
          </Route>
          <Route element={<ProtectedRoute requireAdmin />}>
            <Route path="/admin" element={<AdminDashboard />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
      </AuthProvider>
    </LanguageProvider>
    </ThemeProvider>
  );
}

export default App;
