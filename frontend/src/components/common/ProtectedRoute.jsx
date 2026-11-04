import React from 'react';
import { Navigate, useLocation, Link } from 'react-router-dom';
import { useAuth, getRoleDashboardUrl } from '../../context/AuthContext';
import { ShieldAlert, ArrowLeft } from 'lucide-react';

/**
 * Route protection guard with role authorization checks
 * @param {object} props
 * @param {React.ReactNode} props.children
 * @param {string[]} [props.allowedRoles] - Optional list of authorized roles
 */
export default function ProtectedRoute({ children, allowedRoles = [] }) {
  const { isAuthenticated, role, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center space-y-4">
        <div className="w-10 h-10 border-4 border-rwanda-green/30 border-t-rwanda-green rounded-full animate-spin"></div>
        <p className="text-sm text-slate-500 font-medium font-['Outfit']">Verifying your Umurava credentials...</p>
      </div>
    );
  }

  // Not authenticated -> Redirect to Login
  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // Authenticated but role not authorized for this specific route
  if (allowedRoles.length > 0 && !allowedRoles.includes(role)) {
    const userHome = getRoleDashboardUrl(role);
    return (
      <div className="max-w-md mx-auto my-16 px-6 py-10 bg-white rounded-3xl shadow-xl border border-red-100 text-center space-y-5">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-red-50 text-red-600 flex items-center justify-center">
          <ShieldAlert className="w-8 h-8" />
        </div>
        <h2 className="text-2xl font-bold font-['Outfit'] text-slate-900">Access Restricted</h2>
        <p className="text-sm text-slate-600 leading-relaxed">
          Your current account role is <strong className="text-slate-900">{role}</strong>. This section is reserved for{' '}
          <span className="font-semibold text-red-600">{allowedRoles.join(' or ')}</span> accounts.
        </p>
        <div className="pt-2">
          <Link
            to={userHome}
            className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Go to My Dashboard</span>
          </Link>
        </div>
      </div>
    );
  }

  return children;
}
