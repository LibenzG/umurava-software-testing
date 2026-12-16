import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth, getRoleDashboardUrl } from '../../context/AuthContext';
import Avatar from './Avatar';
import NotificationBell from './NotificationBell';
import { 
  Menu, 
  X, 
  Hammer, 
  User, 
  LogOut, 
  ShieldCheck, 
  Search, 
  Wrench,
  LayoutDashboard
} from 'lucide-react';

export default function Navbar() {
  const { user, isAuthenticated, logout, role } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const dashboardUrl = getRoleDashboardUrl(role);

  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo & Brand */}
          <Link to="/" className="flex items-center space-x-3 group">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-rwanda-green to-rwanda-green-dark flex items-center justify-center text-white shadow-md group-hover:scale-105 transition-transform">
              <Hammer className="w-5 h-5 text-rwanda-yellow" />
            </div>
            <div>
              <div className="flex items-center space-x-1.5">
                <span className="font-extrabold text-xl tracking-tight text-slate-900 font-['Outfit']">
                  UMURAVA
                </span>
                <span className="inline-block w-2 h-2 rounded-full bg-rwanda-yellow animate-pulse"></span>
              </div>
              <p className="text-[10px] text-slate-400 font-medium tracking-wider uppercase -mt-1">
                Kigali Artisan Hub
              </p>
            </div>
          </Link>

          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex items-center space-x-8">
            <Link
              to="/search"
              className="flex items-center space-x-1.5 text-sm font-semibold text-slate-600 hover:text-rwanda-green transition-colors"
            >
              <Search className="w-4 h-4 text-slate-400" />
              <span>Find Artisans</span>
            </Link>

            <Link
              to="/#categories"
              className="text-sm font-semibold text-slate-600 hover:text-rwanda-green transition-colors"
            >
              Skills & Trades
            </Link>

            <Link
              to="/#how-it-works"
              className="text-sm font-semibold text-slate-600 hover:text-rwanda-green transition-colors"
            >
              How It Works
            </Link>
          </nav>

          {/* User Auth Actions */}
          <div className="hidden md:flex items-center space-x-4">
            {isAuthenticated ? (
              <div className="flex items-center space-x-3">
                {/* Notification Bell */}
                <NotificationBell />

                {/* Role-Specific Portal Button */}
                <Link
                  to={dashboardUrl}
                  className="flex items-center space-x-1.5 px-3.5 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors shadow-xs"
                >
                  <LayoutDashboard className="w-3.5 h-3.5 text-rwanda-yellow" />
                  <span>My Dashboard</span>
                </Link>

                {/* Role Badge */}
                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-extrabold tracking-wider uppercase ${
                  role === 'ADMIN'
                    ? 'bg-purple-100 text-purple-800 border border-purple-200'
                    : role === 'ARTISAN'
                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                    : 'bg-blue-100 text-blue-800 border border-blue-200'
                }`}>
                  {role}
                </span>

                {/* User Name & Logout */}
                <div className="flex items-center space-x-2.5 pl-2 border-l border-slate-200">
                  <Avatar src={user?.avatarUrl} name={user?.fullName} size="xs" />
                  <span className="text-sm font-bold text-slate-800 max-w-[140px] truncate">
                    {user?.fullName || 'User'}
                  </span>
                  <button
                    onClick={handleLogout}
                    title="Sign Out"
                    className="p-1.5 rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex items-center space-x-3">
                <Link
                  to="/login"
                  className="text-sm font-semibold text-slate-700 hover:text-rwanda-green px-3.5 py-2 rounded-xl hover:bg-slate-50 transition-colors"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center justify-center px-4 py-2 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-rwanda-green to-rwanda-green-light hover:brightness-105 shadow-sm shadow-emerald-900/20 active:scale-95 transition-all"
                >
                  Join Umurava
                </Link>
              </div>
            )}
          </div>

          {/* Mobile menu button & notification bell */}
          <div className="md:hidden flex items-center space-x-1">
            {isAuthenticated && <NotificationBell />}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-lg text-slate-600 hover:bg-slate-100 transition-colors"
              aria-label="Toggle Navigation Menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu Dropdown */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-white border-b border-slate-200 px-4 pt-2 pb-6 space-y-3">
          <Link
            to="/search"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-3 py-2 rounded-lg text-base font-medium text-slate-700 hover:bg-slate-50"
          >
            Find Artisans
          </Link>
          <Link
            to="/#categories"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-3 py-2 rounded-lg text-base font-medium text-slate-700 hover:bg-slate-50"
          >
            Skills & Trades
          </Link>
          <Link
            to="/#how-it-works"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-3 py-2 rounded-lg text-base font-medium text-slate-700 hover:bg-slate-50"
          >
            How It Works
          </Link>

          <div className="pt-4 border-t border-slate-100 space-y-2">
            {isAuthenticated ? (
              <>
                <div className="flex items-center space-x-3 px-3 py-2 text-sm text-slate-500">
                  <Avatar src={user?.avatarUrl} name={user?.fullName} size="sm" />
                  <div>
                    <strong className="block text-slate-900">{user?.fullName}</strong>
                    <span className="text-xs text-slate-400">{role}</span>
                  </div>
                </div>
                <Link
                  to={dashboardUrl}
                  onClick={() => setMobileMenuOpen(false)}
                  className="block px-3 py-2 rounded-lg text-sm font-bold text-rwanda-green bg-emerald-50"
                >
                  Go to {role} Dashboard
                </Link>
                <button
                  onClick={() => {
                    handleLogout();
                    setMobileMenuOpen(false);
                  }}
                  className="w-full text-left px-3 py-2 rounded-lg text-sm font-medium text-red-600 hover:bg-red-50"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-3 pt-2">
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="text-center px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="text-center px-4 py-2.5 rounded-xl bg-rwanda-green text-sm font-semibold text-white"
                >
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
