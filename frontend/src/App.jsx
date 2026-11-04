import React from 'react';
import { Routes, Route } from 'react-router-dom';
import Navbar from './components/common/Navbar';
import Footer from './components/common/Footer';
import ProtectedRoute from './components/common/ProtectedRoute';

import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ArtisanSearchPage from './pages/ArtisanSearchPage';
import ArtisanDetailPage from './pages/ArtisanDetailPage';
import ClientDashboardPage from './pages/ClientDashboardPage';
import ArtisanDashboardPage from './pages/ArtisanDashboardPage';
import AdminDashboardPage from './pages/AdminDashboardPage';
import BookingPage from './pages/BookingPage';

function NotFoundPage() {
  return (
    <div className="max-w-md mx-auto px-4 py-24 text-center space-y-4">
      <h1 className="text-6xl font-extrabold text-rwanda-green font-['Outfit']">404</h1>
      <h2 className="text-2xl font-bold text-slate-800">Page Not Found</h2>
      <p className="text-slate-500">The page you are looking for does not exist.</p>
    </div>
  );
}

export default function App() {
  return (
    <div className="min-h-screen flex flex-col bg-rwanda-sand-50 selection:bg-rwanda-yellow selection:text-slate-900">
      <Navbar />
      <main className="flex-1">
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/search" element={<ArtisanSearchPage />} />
          <Route path="/artisans/:id" element={<ArtisanDetailPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          {/* Booking Page (Client or Guest redirect) */}
          <Route path="/book/:artisanId" element={<BookingPage />} />

          {/* Role-Protected Client Routes */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute allowedRoles={['CLIENT']}>
                <ClientDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard/client"
            element={
              <ProtectedRoute allowedRoles={['CLIENT']}>
                <ClientDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/client/dashboard"
            element={
              <ProtectedRoute allowedRoles={['CLIENT']}>
                <ClientDashboardPage />
              </ProtectedRoute>
            }
          />

          {/* Role-Protected Artisan Routes */}
          <Route
            path="/dashboard/artisan"
            element={
              <ProtectedRoute allowedRoles={['ARTISAN']}>
                <ArtisanDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/artisan/dashboard"
            element={
              <ProtectedRoute allowedRoles={['ARTISAN']}>
                <ArtisanDashboardPage />
              </ProtectedRoute>
            }
          />

          {/* Role-Protected Admin Routes */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <AdminDashboardPage />
              </ProtectedRoute>
            }
          />

          {/* Fallback 404 */}
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
      <Footer />
    </div>
  );
}
