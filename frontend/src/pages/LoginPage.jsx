import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api/client';
import { 
  Hammer, 
  Mail, 
  Lock, 
  Eye, 
  EyeOff, 
  ArrowRight, 
  AlertCircle, 
  CheckCircle2,
  Sparkles,
  ShieldCheck,
  User,
  Wrench
} from 'lucide-react';

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();

  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const isSessionExpired = new URLSearchParams(location.search).get('expired') === '1';

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    // Clear specific field error when typing
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: null }));
    }
    setErrorMessage('');
  };

  const handleQuickFill = (email, password) => {
    setFormData({ email, password });
    setErrorMessage('');
    setFieldErrors({});
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMessage('');
    setFieldErrors({});

    try {
      const response = await api.post('/auth/login', formData);
      if (response.success && response.data) {
        const { token, user } = response.data;
        const redirectUrl = login(token, user);
        // Check if there was an intended redirect location from ProtectedRoute
        const fromPath = location.state?.from?.pathname;
        navigate(fromPath || redirectUrl, { replace: true });
      }
    } catch (err) {
      if (err.errors && Array.isArray(err.errors)) {
        const mappedErrors = {};
        err.errors.forEach((item) => {
          mappedErrors[item.field] = item.message;
        });
        setFieldErrors(mappedErrors);
      }
      setErrorMessage(err.message || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center space-y-3">
        <Link to="/" className="inline-flex items-center space-x-2.5 group">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-rwanda-green to-rwanda-green-dark flex items-center justify-center text-white shadow-lg group-hover:scale-105 transition-transform">
            <Hammer className="w-6 h-6 text-rwanda-yellow" />
          </div>
          <span className="font-extrabold text-2xl tracking-tight text-slate-900 font-['Outfit']">
            UMURAVA
          </span>
        </Link>
        <h1 className="text-3xl font-extrabold text-slate-900 font-['Outfit']">
          Sign In to Your Account
        </h1>
        <p className="text-sm text-slate-600">
          Access your bookings, artisan portal, or administrative control panel.
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md px-4">
        <div className="bg-white py-8 px-6 sm:px-10 shadow-xl shadow-slate-200/60 rounded-3xl border border-slate-200/80 space-y-6">
          
          {/* Session Expired Banner */}
          {isSessionExpired && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>Your session has expired. Please log in again to continue.</span>
            </div>
          )}

          {/* Error Message Banner */}
          {errorMessage && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-start space-x-2">
              <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <span className="font-semibold">Authentication Failed</span>
                <p>{errorMessage}</p>
              </div>
            </div>
          )}

          {/* Quick Demo Autofill Pills (Development Only) */}
          {import.meta.env.DEV && (
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/60 space-y-2">
              <div className="flex items-center space-x-1.5 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5 text-rwanda-yellow" />
                <span>Quick Demo Logins</span>
              </div>
              <div className="grid grid-cols-3 gap-1.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => handleQuickFill('aline.mutesi@gmail.com', 'Password123!')}
                  className="py-1 px-2 rounded-lg bg-white border border-slate-200 hover:border-rwanda-green text-slate-700 font-medium truncate hover:shadow-xs transition-all flex items-center justify-center space-x-1"
                  title="Client: Aline Mutesi"
                >
                  <User className="w-3 h-3 text-blue-600 shrink-0" />
                  <span>Client</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickFill('jeanluc.habimana@umurava.rw', 'Password123!')}
                  className="py-1 px-2 rounded-lg bg-white border border-slate-200 hover:border-rwanda-green text-slate-700 font-medium truncate hover:shadow-xs transition-all flex items-center justify-center space-x-1"
                  title="Artisan: Jean-Luc Habimana"
                >
                  <Wrench className="w-3 h-3 text-emerald-600 shrink-0" />
                  <span>Artisan</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickFill('admin@umurava.rw', 'Password123!')}
                  className="py-1 px-2 rounded-lg bg-white border border-slate-200 hover:border-rwanda-green text-slate-700 font-medium truncate hover:shadow-xs transition-all flex items-center justify-center space-x-1"
                  title="Admin: System Administrator"
                >
                  <ShieldCheck className="w-3 h-3 text-purple-600 shrink-0" />
                  <span>Admin</span>
                </button>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Email or Phone Input */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Email or Phone Number
              </label>
              <div className="relative rounded-xl shadow-xs">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Mail className="w-4 h-4" />
                </div>
                <input
                  type="text"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="name@email.com or 0788123456"
                  required
                  className={`block w-full pl-10 pr-3.5 py-2.5 text-sm rounded-xl border ${
                    fieldErrors.email ? 'border-red-400 focus:ring-red-400' : 'border-slate-300 focus:border-rwanda-green focus:ring-rwanda-green'
                  } outline-none transition-all`}
                />
              </div>
              {fieldErrors.email && (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.email}</p>
              )}
            </div>

            {/* Password Input */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Password
                </label>
              </div>
              <div className="relative rounded-xl shadow-xs">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="••••••••"
                  required
                  className={`block w-full pl-10 pr-10 py-2.5 text-sm rounded-xl border ${
                    fieldErrors.password ? 'border-red-400 focus:ring-red-400' : 'border-slate-300 focus:border-rwanda-green focus:ring-rwanda-green'
                  } outline-none transition-all`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {fieldErrors.password && (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.password}</p>
              )}
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 inline-flex items-center justify-center px-4 py-3 rounded-xl bg-gradient-to-r from-rwanda-green to-rwanda-green-light hover:brightness-105 active:scale-95 text-white font-semibold text-sm shadow-md transition-all disabled:opacity-50 disabled:pointer-events-none"
            >
              {loading ? (
                <div className="flex items-center space-x-2">
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                  <span>Authenticating...</span>
                </div>
              ) : (
                <div className="flex items-center space-x-2">
                  <span>Sign In to Umurava</span>
                  <ArrowRight className="w-4 h-4" />
                </div>
              )}
            </button>
          </form>

          {/* Footer Navigation */}
          <div className="pt-4 border-t border-slate-100 text-center text-xs text-slate-600">
            Don't have an account yet?{' '}
            <Link to="/register" className="font-bold text-rwanda-green hover:underline">
              Register here
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
