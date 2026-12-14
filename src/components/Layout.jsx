import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  Briefcase,
  LayoutDashboard,
  ListChecks,
  Calendar,
  FolderOpen,
  User,
  LogOut,
  Menu,
  X,
  Moon,
  Sun,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { clearCandidatures } from '../store/candidaturesSlice';
import { clearProfile, selectProfile } from '../store/profileSlice';
import NotificationsBell from './NotificationsBell';
import LanguageSelector from './LanguageSelector';

export default function Layout() {
  const { user, isDemo, signOut } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const { t } = useLanguage();
  const profile = useSelector(selectProfile);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleSignOut = async () => {
    await signOut();
    dispatch(clearCandidatures());
    dispatch(clearProfile());
    navigate('/login', { replace: true });
  };

  const userInitial = user?.email?.charAt(0).toUpperCase() || 'U';
  const closeSidebar = () => setSidebarOpen(false);

  return (
    <div className="app-shell">
      <div
        className={`sidebar-backdrop ${sidebarOpen ? 'open' : ''}`}
        onClick={closeSidebar}
      />

      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="brand">
          <div className="brand-icon" aria-hidden="true">
            <Briefcase size={20} />
          </div>
          <div>
            <div className="brand-title">Job Tracker</div>
            <div className="brand-sub">{t('appSub')}</div>
          </div>
        </div>

        <nav className="nav-list" aria-label="Navigation principale">
          <NavLink
            to="/"
            end
            onClick={closeSidebar}
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
          >
            <LayoutDashboard size={18} />
            {t('navDashboard')}
          </NavLink>
          <NavLink
            to="/candidatures"
            onClick={closeSidebar}
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
          >
            <ListChecks size={18} />
            {t('navCandidatures')}
          </NavLink>
          <NavLink
            to="/calendrier"
            onClick={closeSidebar}
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
          >
            <Calendar size={18} />
            {t('navCalendar')}
          </NavLink>
          <NavLink
            to="/documents"
            onClick={closeSidebar}
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
          >
            <FolderOpen size={18} />
            {t('navDocuments')}
          </NavLink>
          <NavLink
            to="/profil"
            onClick={closeSidebar}
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
          >
            <User size={18} />
            {t('navProfile')}
          </NavLink>
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-toggles">
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={toggleTheme}
              style={{ flex: 1, justifyContent: 'flex-start' }}
            >
              {isDark ? <Sun size={15} /> : <Moon size={15} />}
              {isDark ? t('lightMode') : t('darkMode')}
            </button>
            <LanguageSelector compact dropUp />
          </div>

          <div className="user-chip">
            <div className="user-avatar" aria-hidden="true">
              {profile?.avatar_url ? (
                <img src={profile.avatar_url} alt="Avatar" />
              ) : (
                userInitial
              )}
            </div>
            <div className="user-email" title={user?.email}>
              {isDemo ? t('demoVisitor') : profile?.full_name || user?.email}
            </div>
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-block btn-sm"
            onClick={handleSignOut}
          >
            <LogOut size={15} />
            {isDemo ? t('exitDemo') : t('signOut')}
          </button>
        </div>
      </aside>

      <div className="main-area">
        {/* Barre supérieure (desktop: cloche notifications + langue) */}
        <div className="desktop-topbar">
          <NotificationsBell />
          <LanguageSelector />
        </div>

        <header className="mobile-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              className="brand-icon"
              style={{ width: 32, height: 32 }}
              aria-hidden="true"
            >
              <Briefcase size={16} />
            </div>
            <span className="brand-title">Job Tracker</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <NotificationsBell />
            <LanguageSelector compact />
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={toggleTheme}
              aria-label={isDark ? t('lightMode') : t('darkMode')}
            >
              {isDark ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setSidebarOpen((prev) => !prev)}
              aria-label={sidebarOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
            >
              {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </header>

        <main className="main-content">
          {isDemo && (
            <div className="demo-banner">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <Sparkles size={16} />
                <span>
                  <strong>{t('demoBannerTitle')}</strong> {t('demoBannerDesc')}
                </span>
              </span>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleSignOut}
              >
                {t('createMyAccount')}
              </button>
            </div>
          )}

          <Outlet />
        </main>
      </div>
    </div>
  );
}
