import { Navigate, Outlet } from 'react-router-dom';

function isTokenValid(token: string | null): boolean {
  if (!token) return false;
  const clean = token.trim();
  if (!clean || clean === 'null' || clean === 'undefined') return false;

  const parts = clean.split('.');
  if (parts.length !== 3) return false;

  try {
    const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));
    if (typeof payload.exp === 'number') {
      const nowInSeconds = Math.floor(Date.now() / 1000);
      if (payload.exp <= nowInSeconds) {
        return false;
      }
    }
    return true;
  } catch {
    return false;
  }
}

export const ProtectedRoute = () => {
  const token = localStorage.getItem('token');

  if (!isTokenValid(token)) {
    localStorage.removeItem('token');
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
};