import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import CandidaturesPage from './pages/CandidaturesPage';
import CandidatureDetailPage from './pages/CandidatureDetailPage';
import CalendrierPage from './pages/CalendrierPage';
import DocumentsPage from './pages/DocumentsPage';
import ProfilPage from './pages/ProfilPage';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Route publique */}
        <Route path="/login" element={<LoginPage />} />

        {/* Routes protégées (utilisateur connecté ou mode démo) */}
        <Route element={<ProtectedRoute />}>
          <Route element={<Layout />}>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/candidatures" element={<CandidaturesPage />} />
            <Route
              path="/candidatures/:id"
              element={<CandidatureDetailPage />}
            />
            <Route path="/calendrier" element={<CalendrierPage />} />
            <Route path="/documents" element={<DocumentsPage />} />
            <Route path="/profil" element={<ProfilPage />} />
          </Route>
        </Route>

        {/* Toute autre URL redirige vers le Dashboard */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
