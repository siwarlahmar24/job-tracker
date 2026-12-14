import { useEffect } from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { useAuth } from '../context/AuthContext';
import {
  fetchCandidatures,
  selectHasLoaded,
} from '../store/candidaturesSlice';
import {
  fetchProfile,
  selectProfileLoaded,
} from '../store/profileSlice';

export default function ProtectedRoute() {
  const { user, loading, isConfigured, isDemo } = useAuth();
  const dispatch = useDispatch();
  const hasLoaded = useSelector(selectHasLoaded);
  const profileLoaded = useSelector(selectProfileLoaded);

  useEffect(() => {
    if (user && (isConfigured || isDemo)) {
      if (!hasLoaded) dispatch(fetchCandidatures());
      if (!profileLoaded) dispatch(fetchProfile());
    }
  }, [user, isConfigured, isDemo, hasLoaded, profileLoaded, dispatch]);

  if (loading) {
    return (
      <div className="spinner-center" style={{ minHeight: '100vh' }}>
        <div className="spinner" />
        <span>Chargement de votre espace...</span>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}
