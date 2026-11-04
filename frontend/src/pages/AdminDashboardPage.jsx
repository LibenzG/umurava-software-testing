import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import Avatar from '../components/common/Avatar';
import {
  getAdminStats,
  getArtisansQueue,
  verifyArtisan,
  verifyCertificate,
  getUsersList,
  updateUserStatus,
  getAdminReviews,
  moderateReview,
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
} from '../api/admin.api';
import {
  ShieldCheck,
  Users,
  CheckCircle2,
  Clock,
  Layers,
  AlertCircle,
  Star,
  Search,
  Filter,
  Plus,
  Edit2,
  Trash2,
  Eye,
  EyeOff,
  ExternalLink,
  X,
  Coins,
  Calendar,
  Building2,
  Phone,
  Mail,
  FileText,
  Check,
  Ban,
  RefreshCw,
  Award,
  ChevronRight,
  UserCheck,
  UserX,
  Wrench,
  AlertTriangle,
} from 'lucide-react';

export default function AdminDashboardPage() {
  const { user: currentAdmin } = useAuth();

  // Active Tab
  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'artisans' | 'users' | 'categories' | 'reviews'

  // Global Alert / Banner
  const [feedback, setFeedback] = useState(null); // { type: 'success' | 'error', message: string }

  // 1. Overview State
  const [stats, setStats] = useState(null);
  const [loadingStats, setLoadingStats] = useState(true);

  // 2. Artisans Queue State
  const [artisans, setArtisans] = useState([]);
  const [artisanStatusFilter, setArtisanStatusFilter] = useState('PENDING');
  const [loadingArtisans, setLoadingArtisans] = useState(false);
  const [artisanModal, setArtisanModal] = useState({
    isOpen: false,
    artisan: null,
    action: 'APPROVE', // 'APPROVE' | 'REJECT'
    reason: '',
  });

  // 3. Certificate Modal State
  const [certModal, setCertModal] = useState({
    isOpen: false,
    cert: null,
    action: 'APPROVE', // 'APPROVE' | 'REJECT'
    reason: '',
  });

  // 4. Users State
  const [users, setUsers] = useState([]);
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('');
  const [loadingUsers, setLoadingUsers] = useState(false);

  // 5. Categories State
  const [categories, setCategories] = useState([]);
  const [loadingCategories, setLoadingCategories] = useState(false);
  const [categoryModal, setCategoryModal] = useState({
    isOpen: false,
    isEdit: false,
    category: null,
    name: '',
    slug: '',
    description: '',
    icon: 'Briefcase',
    isActive: true,
  });

  // 6. Reviews Moderation State
  const [reviews, setReviews] = useState([]);
  const [reviewFilter, setReviewFilter] = useState('ALL');
  const [loadingReviews, setLoadingReviews] = useState(false);
  const [reviewModal, setReviewModal] = useState({
    isOpen: false,
    review: null,
    reason: '',
  });

  const showNotification = (type, message) => {
    setFeedback({ type, message });
    setTimeout(() => {
      setFeedback(null);
    }, 6000);
  };

  // Fetch Dashboard Stats
  const fetchStats = useCallback(async () => {
    setLoadingStats(true);
    try {
      const res = await getAdminStats();
      if (res.success) {
        setStats(res.data);
      }
    } catch (err) {
      showNotification('error', err.response?.data?.message || err.message || 'Failed to load stats');
    } finally {
      setLoadingStats(false);
    }
  }, []);

  // Fetch Artisans Queue
  const fetchArtisans = useCallback(async () => {
    setLoadingArtisans(true);
    try {
      const params = {};
      if (artisanStatusFilter !== 'ALL') {
        params.status = artisanStatusFilter;
      }
      const res = await getArtisansQueue(params);
      if (res.success) {
        setArtisans(res.data.artisans || []);
      }
    } catch (err) {
      showNotification('error', err.response?.data?.message || err.message || 'Failed to load artisans queue');
    } finally {
      setLoadingArtisans(false);
    }
  }, [artisanStatusFilter]);

  // Fetch Users
  const fetchUsers = useCallback(async () => {
    setLoadingUsers(true);
    try {
      const params = {};
      if (userSearch.trim()) params.search = userSearch.trim();
      if (userRoleFilter) params.role = userRoleFilter;
      const res = await getUsersList(params);
      if (res.success) {
        setUsers(res.data.users || []);
      }
    } catch (err) {
      showNotification('error', err.response?.data?.message || err.message || 'Failed to load users');
    } finally {
      setLoadingUsers(false);
    }
  }, [userSearch, userRoleFilter]);

  // Fetch Categories
  const fetchCategories = useCallback(async () => {
    setLoadingCategories(true);
    try {
      const res = await getCategories({ includeInactive: true });
      if (res.success) {
        setCategories(res.data || []);
      }
    } catch (err) {
      showNotification('error', err.response?.data?.message || err.message || 'Failed to load categories');
    } finally {
      setLoadingCategories(false);
    }
  }, []);

  // Fetch Reviews
  const fetchReviews = useCallback(async () => {
    setLoadingReviews(true);
    try {
      const params = {};
      if (reviewFilter === 'HIDDEN') params.isHidden = 'true';
      if (reviewFilter === 'VISIBLE') params.isHidden = 'false';
      const res = await getAdminReviews(params);
      if (res.success) {
        setReviews(res.data.reviews || []);
      }
    } catch (err) {
      showNotification('error', err.response?.data?.message || err.message || 'Failed to load reviews');
    } finally {
      setLoadingReviews(false);
    }
  }, [reviewFilter]);

  // Load appropriate data based on active tab
  useEffect(() => {
    if (activeTab === 'overview') fetchStats();
    if (activeTab === 'artisans') fetchArtisans();
    if (activeTab === 'users') fetchUsers();
    if (activeTab === 'categories') fetchCategories();
    if (activeTab === 'reviews') fetchReviews();
  }, [activeTab, fetchStats, fetchArtisans, fetchUsers, fetchCategories, fetchReviews]);

  // --- Handlers: Artisan Verification ---
  const handleArtisanVerificationSubmit = async (e) => {
    e.preventDefault();
    const { artisan, action, reason } = artisanModal;
    if (!artisan) return;

    if (action === 'REJECT' && (!reason || reason.trim().length < 5)) {
      showNotification('error', 'A rejection reason of at least 5 characters is required.');
      return;
    }

    try {
      const payload = {
        status: action === 'APPROVE' ? 'APPROVED' : 'REJECTED',
        rejectionReason: action === 'REJECT' ? reason.trim() : undefined,
        notes: action === 'APPROVE' ? 'Credentials and National ID verified by Administrator' : undefined,
      };
      const res = await verifyArtisan(artisan.id, payload);
      if (res.success) {
        showNotification(
          'success',
          `Artisan ${artisan.user?.fullName} has been ${action === 'APPROVE' ? 'APPROVED and is now publicly visible' : 'REJECTED'}.`
        );
        setArtisanModal({ isOpen: false, artisan: null, action: 'APPROVE', reason: '' });
        fetchArtisans();
        fetchStats();
      }
    } catch (err) {
      showNotification('error', err.response?.data?.message || err.message || 'Verification update failed.');
    }
  };

  // --- Handlers: Certificate Review ---
  const handleCertificateVerificationSubmit = async (e) => {
    e.preventDefault();
    const { cert, action, reason } = certModal;
    if (!cert) return;

    if (action === 'REJECT' && (!reason || reason.trim().length < 5)) {
      showNotification('error', 'A rejection reason of at least 5 characters is required for certificates.');
      return;
    }

    try {
      const payload = {
        status: action === 'APPROVE' ? 'APPROVED' : 'REJECTED',
        rejectionReason: action === 'REJECT' ? reason.trim() : undefined,
      };
      const res = await verifyCertificate(cert.id, payload);
      if (res.success) {
        showNotification(
          'success',
          `Certificate "${cert.title}" has been ${action === 'APPROVE' ? 'APPROVED' : 'REJECTED'}.`
        );
        setCertModal({ isOpen: false, cert: null, action: 'APPROVE', reason: '' });
        fetchArtisans();
      }
    } catch (err) {
      showNotification('error', err.response?.data?.message || err.message || 'Certificate update failed.');
    }
  };

  // --- Handlers: User Management ---
  const handleToggleUserStatus = async (userToUpdate) => {
    if (userToUpdate.id === currentAdmin.id) {
      showNotification('error', 'Administrators cannot deactivate their own account.');
      return;
    }

    const newStatus = !userToUpdate.isActive;
    const confirmMsg = newStatus
      ? `Reactivate account for ${userToUpdate.fullName}?`
      : `Deactivate account for ${userToUpdate.fullName}? They will be blocked from logging in.`;

    if (!window.confirm(confirmMsg)) return;

    try {
      const res = await updateUserStatus(userToUpdate.id, { isActive: newStatus });
      if (res.success) {
        showNotification('success', res.message || `User status updated successfully.`);
        fetchUsers();
        fetchStats();
      }
    } catch (err) {
      showNotification('error', err.response?.data?.message || err.message || 'Failed to update user status.');
    }
  };

  // --- Handlers: Category Management ---
  const handleSaveCategory = async (e) => {
    e.preventDefault();
    const { isEdit, category, name, slug, description, icon, isActive } = categoryModal;

    if (!name.trim()) {
      showNotification('error', 'Category name is required.');
      return;
    }

    try {
      if (isEdit && category) {
        const res = await updateCategory(category.id, {
          name: name.trim(),
          slug: slug.trim() || undefined,
          description: description.trim() || null,
          icon: icon.trim() || 'Briefcase',
          isActive,
        });
        if (res.success) {
          showNotification('success', `Category "${name}" updated successfully.`);
        }
      } else {
        const res = await createCategory({
          name: name.trim(),
          slug: slug.trim() || undefined,
          description: description.trim() || null,
          icon: icon.trim() || 'Briefcase',
        });
        if (res.success) {
          showNotification('success', `Category "${name}" created successfully.`);
        }
      }
      setCategoryModal({
        isOpen: false,
        isEdit: false,
        category: null,
        name: '',
        slug: '',
        description: '',
        icon: 'Briefcase',
        isActive: true,
      });
      fetchCategories();
    } catch (err) {
      showNotification('error', err.response?.data?.message || err.message || 'Failed to save category.');
    }
  };

  const handleDeleteCategory = async (cat) => {
    const confirmMsg = `Are you sure you want to delete category "${cat.name}"? If artisans are assigned, it will be deactivated instead.`;
    if (!window.confirm(confirmMsg)) return;

    try {
      const res = await deleteCategory(cat.id);
      if (res.success) {
        showNotification('success', res.message || 'Category deleted / deactivated.');
        fetchCategories();
      }
    } catch (err) {
      showNotification('error', err.response?.data?.message || err.message || 'Failed to delete category.');
    }
  };

  // --- Handlers: Review Moderation ---
  const handleReviewModerationSubmit = async (e) => {
    e.preventDefault();
    const { review, reason } = reviewModal;
    if (!review) return;

    try {
      const newHiddenState = !review.isHidden;
      const res = await moderateReview(review.id, {
        isHidden: newHiddenState,
        reason: newHiddenState ? reason.trim() || 'Violated community guidelines' : null,
      });
      if (res.success) {
        showNotification(
          'success',
          `Review has been ${newHiddenState ? 'hidden from public profiles' : 'restored to public profiles'}.`
        );
        setReviewModal({ isOpen: false, review: null, reason: '' });
        fetchReviews();
      }
    } catch (err) {
      showNotification('error', err.response?.data?.message || err.message || 'Failed to moderate review.');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Admin Header Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-purple-950 via-slate-900 to-slate-900 text-white p-6 sm:p-8 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex flex-col sm:flex-row sm:items-center space-y-4 sm:space-y-0 sm:space-x-5">
          <Avatar
            src={currentAdmin?.avatarUrl}
            name={currentAdmin?.fullName}
            size="xl"
            className="w-16 h-16 sm:w-20 sm:h-20 !rounded-3xl ring-4 ring-purple-500/30 shadow-lg"
          />
          <div className="space-y-1">
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-purple-500/20 text-purple-300 text-xs font-semibold">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Administrative Console • Umuyobozi Mukuru</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold font-['Outfit']">
              Platform Administration
            </h1>
            <p className="text-slate-300 text-xs sm:text-sm max-w-xl">
              Logged in as <strong className="text-white">{currentAdmin?.fullName}</strong> ({currentAdmin?.email}). Manage artisan verification, user security, trade categories, and reviews.
            </p>
          </div>
        </div>

        {/* Quick Simulated Revenue Pill */}
        {stats && (
          <div className="bg-white/10 backdrop-blur-md px-4 py-3 rounded-2xl border border-white/10 text-right shrink-0">
            <div className="text-[11px] font-bold text-amber-400 uppercase tracking-wider flex items-center justify-end space-x-1">
              <Coins className="w-3.5 h-3.5" />
              <span>Simulated Revenue</span>
            </div>
            <div className="text-xl sm:text-2xl font-black text-white font-['Outfit']">
              {stats.revenue?.formatted || '0 RWF'}
            </div>
            <div className="text-[10px] text-slate-300">Class Project Demo</div>
          </div>
        )}
      </div>

      {/* Global Toast / Feedback */}
      {feedback && (
        <div
          className={`p-4 rounded-2xl border text-sm flex items-center justify-between shadow-sm animate-fade-in ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          <div className="flex items-center space-x-3">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
            )}
            <span className="font-medium">{feedback.message}</span>
          </div>
          <button
            onClick={() => setFeedback(null)}
            className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex overflow-x-auto space-x-2 border-b border-slate-200 pb-2 scrollbar-none">
        {[
          { id: 'overview', label: 'Overview & Metrics', icon: Layers },
          { id: 'artisans', label: 'Artisan Verification Queue', icon: UserCheck, badge: stats?.artisans?.byStatus?.PENDING },
          { id: 'users', label: 'User Management', icon: Users },
          { id: 'categories', label: 'Categories Management', icon: Wrench },
          { id: 'reviews', label: 'Review Moderation', icon: Star },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center space-x-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap transition-all ${
                isActive
                  ? 'bg-purple-900 text-white shadow-md'
                  : 'text-slate-600 hover:text-purple-900 hover:bg-slate-100'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
              {typeof tab.badge === 'number' && tab.badge > 0 && (
                <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                  isActive ? 'bg-amber-400 text-slate-900' : 'bg-amber-100 text-amber-800'
                }`}>
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* TAB 1: OVERVIEW & METRICS */}
      {activeTab === 'overview' && (
        <div className="space-y-8 animate-fade-in">
          {loadingStats ? (
            <div className="p-12 text-center text-slate-400">
              <RefreshCw className="w-8 h-8 animate-spin mx-auto mb-2 text-purple-600" />
              <p className="text-sm font-medium">Aggregating system statistics...</p>
            </div>
          ) : stats ? (
            <>
              {/* Aggregated KPI Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {/* Users Metric */}
                <div className="p-6 bg-white rounded-2xl border border-slate-200/80 shadow-xs space-y-2">
                  <div className="flex items-center justify-between text-slate-400">
                    <span className="text-xs font-bold uppercase tracking-wider">Total Users</span>
                    <Users className="w-5 h-5 text-blue-600" />
                  </div>
                  <p className="text-3xl font-black text-slate-900 font-['Outfit']">
                    {stats.users?.total || 0}
                  </p>
                  <div className="text-[11px] text-slate-500 flex flex-wrap gap-x-2">
                    <span>{stats.users?.byRole?.CLIENT || 0} Clients</span>
                    <span>•</span>
                    <span>{stats.users?.byRole?.ARTISAN || 0} Artisans</span>
                    <span>•</span>
                    <span>{stats.users?.byRole?.ADMIN || 0} Admins</span>
                  </div>
                </div>

                {/* Artisan Verification Metric */}
                <div className="p-6 bg-white rounded-2xl border border-slate-200/80 shadow-xs space-y-2">
                  <div className="flex items-center justify-between text-slate-400">
                    <span className="text-xs font-bold uppercase tracking-wider">Verification Queue</span>
                    <Clock className="w-5 h-5 text-amber-500" />
                  </div>
                  <p className="text-3xl font-black text-slate-900 font-['Outfit']">
                    {stats.artisans?.byStatus?.PENDING || 0}
                  </p>
                  <div className="text-[11px] text-slate-500 flex flex-wrap gap-x-2">
                    <span className="text-emerald-700 font-medium">
                      {stats.artisans?.byStatus?.APPROVED || 0} Approved
                    </span>
                    <span>•</span>
                    <span className="text-red-700 font-medium">
                      {stats.artisans?.byStatus?.REJECTED || 0} Rejected
                    </span>
                  </div>
                </div>

                {/* Bookings Metric */}
                <div className="p-6 bg-white rounded-2xl border border-slate-200/80 shadow-xs space-y-2">
                  <div className="flex items-center justify-between text-slate-400">
                    <span className="text-xs font-bold uppercase tracking-wider">Total Bookings</span>
                    <Calendar className="w-5 h-5 text-purple-600" />
                  </div>
                  <p className="text-3xl font-black text-slate-900 font-['Outfit']">
                    {stats.bookings?.total || 0}
                  </p>
                  <div className="text-[11px] text-slate-500 flex flex-wrap gap-x-2">
                    <span>{stats.bookings?.byStatus?.COMPLETED || 0} Completed</span>
                    <span>•</span>
                    <span>{stats.bookings?.byStatus?.IN_PROGRESS || 0} Active</span>
                  </div>
                </div>

                {/* Revenue Metric */}
                <div className="p-6 bg-white rounded-2xl border border-slate-200/80 shadow-xs space-y-2">
                  <div className="flex items-center justify-between text-slate-400">
                    <span className="text-xs font-bold uppercase tracking-wider">Paid Volume</span>
                    <Coins className="w-5 h-5 text-rwanda-green" />
                  </div>
                  <p className="text-3xl font-black text-slate-900 font-['Outfit']">
                    {stats.revenue?.formatted || '0 RWF'}
                  </p>
                  <span className="inline-block px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-900">
                    Simulated (Class Project)
                  </span>
                </div>
              </div>

              {/* Two Column Grid: Top Rated Artisans & Recent Bookings */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Top 5 Artisans */}
                <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <div className="flex items-center space-x-2">
                      <Award className="w-5 h-5 text-amber-500" />
                      <h2 className="text-base font-bold text-slate-900 font-['Outfit']">
                        Top Rated Artisans
                      </h2>
                    </div>
                    <span className="text-xs text-slate-400">By customer rating</span>
                  </div>

                  {stats.topArtisans?.length === 0 ? (
                    <p className="text-xs text-slate-400 py-4 text-center">No approved artisans yet.</p>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {stats.topArtisans?.map((a, idx) => (
                        <div key={a.id} className="py-3 flex items-center justify-between">
                          <div className="flex items-center space-x-3">
                            <span className="text-xs font-black text-slate-300 w-4">#{idx + 1}</span>
                            <Avatar src={a.user?.avatarUrl} name={a.user?.fullName} size="sm" />
                            <div>
                              <div className="text-xs font-bold text-slate-900">{a.user?.fullName}</div>
                              <div className="text-[11px] text-slate-500">{a.category?.name}</div>
                            </div>
                          </div>
                          <div className="flex items-center space-x-1.5 bg-amber-50 px-2.5 py-1 rounded-lg">
                            <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                            <span className="text-xs font-extrabold text-amber-900">
                              {Number(a.averageRating || 0).toFixed(1)}
                            </span>
                            <span className="text-[10px] text-amber-700">({a.totalReviews})</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Recent Bookings */}
                <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <div className="flex items-center space-x-2">
                      <Clock className="w-5 h-5 text-blue-600" />
                      <h2 className="text-base font-bold text-slate-900 font-['Outfit']">
                        Recent Bookings
                      </h2>
                    </div>
                    <span className="text-xs text-slate-400">Latest platform activity</span>
                  </div>

                  {stats.recentBookings?.length === 0 ? (
                    <p className="text-xs text-slate-400 py-4 text-center">No bookings recorded yet.</p>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {stats.recentBookings?.map((b) => (
                        <div key={b.id} className="py-3 flex items-center justify-between text-xs">
                          <div className="space-y-0.5">
                            <div className="font-bold text-slate-900">
                              #{b.bookingNumber} • {b.artisanProfile?.category?.name}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              Client: {b.client?.fullName} → Artisan: {b.artisanProfile?.user?.fullName}
                            </div>
                          </div>
                          <div className="text-right space-y-0.5">
                            <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              b.status === 'COMPLETED' ? 'bg-emerald-100 text-emerald-800' :
                              b.status === 'IN_PROGRESS' ? 'bg-blue-100 text-blue-800' :
                              b.status === 'ACCEPTED' ? 'bg-purple-100 text-purple-800' :
                              b.status === 'PENDING' ? 'bg-amber-100 text-amber-800' :
                              'bg-slate-100 text-slate-700'
                            }`}>
                              {b.status}
                            </span>
                            <div className="text-[10px] font-semibold text-slate-700">
                              {b.agreedPrice?.toLocaleString()} RWF
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </>
          ) : (
            <div className="p-8 text-center bg-white rounded-2xl border border-slate-200">
              <p className="text-sm text-slate-500">Unable to load dashboard statistics.</p>
              <button
                onClick={fetchStats}
                className="mt-3 px-4 py-2 bg-purple-600 text-white rounded-xl text-xs font-semibold"
              >
                Retry
              </button>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: ARTISAN VERIFICATION QUEUE */}
      {activeTab === 'artisans' && (
        <div className="space-y-6 animate-fade-in">
          {/* Subheader and Filters */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200/80">
            <div>
              <h2 className="text-lg font-bold text-slate-900 font-['Outfit']">
                Artisan Verification Queue
              </h2>
              <p className="text-xs text-slate-500">
                Review submitted National IDs and RTB vocational certificates before public directory publishing.
              </p>
            </div>

            <div className="flex items-center space-x-2">
              <span className="text-xs font-medium text-slate-500">Status Filter:</span>
              <select
                value={artisanStatusFilter}
                onChange={(e) => setArtisanStatusFilter(e.target.value)}
                className="text-xs rounded-xl border-slate-200 bg-slate-50 py-2 px-3 focus:ring-purple-500 focus:border-purple-500 font-medium"
              >
                <option value="ALL">All Artisans</option>
                <option value="PENDING">Pending Only</option>
                <option value="APPROVED">Approved Only</option>
                <option value="REJECTED">Rejected Only</option>
              </select>
            </div>
          </div>

          {loadingArtisans ? (
            <div className="p-12 text-center text-slate-400">
              <RefreshCw className="w-8 h-8 animate-spin mx-auto mb-2 text-purple-600" />
              <p className="text-sm font-medium">Fetching artisan verification profiles...</p>
            </div>
          ) : artisans.length === 0 ? (
            <div className="p-12 text-center bg-white rounded-3xl border border-slate-200 space-y-3">
              <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
              <h3 className="text-base font-bold text-slate-900">No Artisans in this Status</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                There are no artisans matching the filter "{artisanStatusFilter}". All submissions are processed.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {artisans.map((artisan) => (
                <div
                  key={artisan.id}
                  className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs space-y-6"
                >
                  {/* Top Bar: Artisan Info & Status Badge */}
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-5">
                    <div className="flex items-start space-x-4">
                      <Avatar
                        src={artisan.user?.avatarUrl}
                        name={artisan.user?.fullName}
                        size="lg"
                        className="w-14 h-14 !rounded-2xl"
                      />
                      <div>
                        <div className="flex items-center space-x-2">
                          <h3 className="text-base font-bold text-slate-900 font-['Outfit']">
                            {artisan.user?.fullName}
                          </h3>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                              artisan.verificationStatus === 'APPROVED'
                                ? 'bg-emerald-100 text-emerald-800'
                                : artisan.verificationStatus === 'REJECTED'
                                ? 'bg-red-100 text-red-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {artisan.verificationStatus}
                          </span>
                        </div>
                        <div className="text-xs text-slate-500 flex flex-wrap gap-x-3 mt-1">
                          <span className="flex items-center space-x-1">
                            <Mail className="w-3 h-3 text-slate-400" />
                            <span>{artisan.user?.email}</span>
                          </span>
                          <span className="flex items-center space-x-1">
                            <Phone className="w-3 h-3 text-slate-400" />
                            <span>{artisan.user?.phone}</span>
                          </span>
                          <span className="flex items-center space-x-1">
                            <Building2 className="w-3 h-3 text-slate-400" />
                            <span>
                              {artisan.district} {artisan.sector ? `(${artisan.sector})` : ''}
                            </span>
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Overall Approve / Reject Action Buttons */}
                    <div className="flex items-center space-x-3 shrink-0">
                      {artisan.verificationStatus !== 'APPROVED' && (
                        <button
                          onClick={() =>
                            setArtisanModal({
                              isOpen: true,
                              artisan,
                              action: 'APPROVE',
                              reason: '',
                            })
                          }
                          className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-xs transition-colors"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Approve Artisan</span>
                        </button>
                      )}
                      {artisan.verificationStatus !== 'REJECTED' && (
                        <button
                          onClick={() =>
                            setArtisanModal({
                              isOpen: true,
                              artisan,
                              action: 'REJECT',
                              reason: '',
                            })
                          }
                          className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold shadow-xs transition-colors"
                        >
                          <Ban className="w-3.5 h-3.5" />
                          <span>Reject Artisan</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* UNMASKED National ID Banner (CRITICAL ADMIN FEATURE) */}
                  <div className="bg-purple-50/70 border border-purple-200/80 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-0.5">
                      <div className="flex items-center space-x-2">
                        <ShieldCheck className="w-4 h-4 text-purple-700" />
                        <span className="text-xs font-bold uppercase tracking-wider text-purple-900">
                          Rwandan National ID (Indangamuntu) • Admin Unmasked View
                        </span>
                      </div>
                      <p className="text-[11px] text-purple-700">
                        Strictly confidential. Visible only to system administrators for official credential verification.
                      </p>
                    </div>
                    <div className="bg-white px-4 py-2 rounded-xl border border-purple-200 shadow-xs">
                      <span className="text-xs font-mono font-black text-purple-950 tracking-wider">
                        {artisan.nationalIdNumber || 'NOT PROVIDED'}
                      </span>
                    </div>
                  </div>

                  {/* Profile Details: Category, Experience, Pricing, Bio */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                    <div className="p-3 bg-slate-50 rounded-xl space-y-1">
                      <span className="text-slate-400 font-medium">Trade Category:</span>
                      <p className="font-bold text-slate-800">{artisan.category?.name || 'Unassigned'}</p>
                    </div>
                    <div className="p-3 bg-slate-50 rounded-xl space-y-1">
                      <span className="text-slate-400 font-medium">Experience & Rate:</span>
                      <p className="font-bold text-slate-800">
                        {artisan.yearsExperience} yrs • {artisan.hourlyRate?.toLocaleString()} RWF / {artisan.pricingType}
                      </p>
                    </div>
                    <div className="p-3 bg-slate-50 rounded-xl space-y-1">
                      <span className="text-slate-400 font-medium">Administrative Notes:</span>
                      <p className="font-medium text-slate-700 italic">
                        {artisan.verificationNotes || 'No verification notes recorded yet.'}
                      </p>
                    </div>
                  </div>

                  {/* Bio Preview */}
                  {artisan.bio && (
                    <div className="text-xs text-slate-600 bg-slate-50/50 p-3 rounded-xl border border-slate-100">
                      <strong className="text-slate-800">Bio:</strong> {artisan.bio}
                    </div>
                  )}

                  {/* Uploaded Certificates List */}
                  <div className="space-y-3 pt-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center space-x-1.5">
                      <Award className="w-3.5 h-3.5 text-slate-400" />
                      <span>Uploaded Vocational Certificates ({artisan.certificates?.length || 0})</span>
                    </h4>

                    {artisan.certificates?.length === 0 ? (
                      <p className="text-xs text-slate-400 italic">No certificates submitted.</p>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {artisan.certificates?.map((cert) => (
                          <div
                            key={cert.id}
                            className="p-3 bg-slate-50 rounded-xl border border-slate-200/70 flex items-start justify-between gap-3 text-xs"
                          >
                            <div className="space-y-1">
                              <div className="font-bold text-slate-900">{cert.title}</div>
                              <div className="text-[11px] text-slate-500">
                                {cert.issuingOrg} • {cert.yearIssued}
                              </div>
                              <span
                                className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
                                  cert.verificationStatus === 'APPROVED'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : cert.verificationStatus === 'REJECTED'
                                    ? 'bg-red-100 text-red-800'
                                    : 'bg-amber-100 text-amber-800'
                                }`}
                              >
                                {cert.verificationStatus}
                              </span>
                              {cert.rejectionReason && (
                                <p className="text-[11px] text-red-600 italic">
                                  Reason: {cert.rejectionReason}
                                </p>
                              )}
                            </div>

                            <div className="flex flex-col items-end space-y-1.5 shrink-0">
                              {cert.fileUrl && (
                                <a
                                  href={cert.fileUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center space-x-1 text-[11px] text-purple-600 hover:text-purple-800 font-semibold"
                                >
                                  <span>View Doc</span>
                                  <ExternalLink className="w-3 h-3" />
                                </a>
                              )}
                              <div className="flex items-center space-x-1">
                                {cert.verificationStatus !== 'APPROVED' && (
                                  <button
                                    onClick={() =>
                                      setCertModal({
                                        isOpen: true,
                                        cert,
                                        action: 'APPROVE',
                                        reason: '',
                                      })
                                    }
                                    title="Approve Certificate"
                                    className="p-1 rounded bg-emerald-100 hover:bg-emerald-200 text-emerald-800"
                                  >
                                    <Check className="w-3 h-3" />
                                  </button>
                                )}
                                {cert.verificationStatus !== 'REJECTED' && (
                                  <button
                                    onClick={() =>
                                      setCertModal({
                                        isOpen: true,
                                        cert,
                                        action: 'REJECT',
                                        reason: '',
                                      })
                                    }
                                    title="Reject Certificate"
                                    className="p-1 rounded bg-red-100 hover:bg-red-200 text-red-800"
                                  >
                                    <Ban className="w-3 h-3" />
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: USER MANAGEMENT */}
      {activeTab === 'users' && (
        <div className="space-y-6 animate-fade-in">
          {/* Search & Filter Header */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200/80 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search users by name, email, or Rwandan phone..."
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2 text-xs rounded-xl border-slate-200 bg-slate-50 focus:ring-purple-500 focus:border-purple-500"
              />
            </div>

            <div className="flex items-center space-x-3">
              <select
                value={userRoleFilter}
                onChange={(e) => setUserRoleFilter(e.target.value)}
                className="text-xs rounded-xl border-slate-200 bg-slate-50 py-2 px-3 focus:ring-purple-500 focus:border-purple-500 font-medium"
              >
                <option value="">All Roles</option>
                <option value="CLIENT">Clients Only</option>
                <option value="ARTISAN">Artisans Only</option>
                <option value="ADMIN">Admins Only</option>
              </select>

              <button
                onClick={fetchUsers}
                className="p-2 bg-slate-100 hover:bg-slate-200 rounded-xl text-slate-600 transition-colors"
                title="Refresh List"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Users Table */}
          {loadingUsers ? (
            <div className="p-12 text-center text-slate-400">
              <RefreshCw className="w-8 h-8 animate-spin mx-auto mb-2 text-purple-600" />
              <p className="text-sm font-medium">Loading user accounts...</p>
            </div>
          ) : users.length === 0 ? (
            <div className="p-12 text-center bg-white rounded-3xl border border-slate-200">
              <Users className="w-8 h-8 text-slate-400 mx-auto mb-2" />
              <p className="text-sm font-medium text-slate-600">No users found matching query.</p>
            </div>
          ) : (
            <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-semibold">
                    <tr>
                      <th className="py-3 px-5">User</th>
                      <th className="py-3 px-4">Contact</th>
                      <th className="py-3 px-4">Role</th>
                      <th className="py-3 px-4">Trade Profile</th>
                      <th className="py-3 px-4">Account Status</th>
                      <th className="py-3 px-5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {users.map((u) => {
                      const isSelf = u.id === currentAdmin.id;
                      return (
                        <tr key={u.id} className="hover:bg-slate-50/50 transition-colors">
                          <td className="py-3.5 px-5">
                            <div className="flex items-center space-x-3">
                              <Avatar src={u.avatarUrl} name={u.fullName} size="sm" />
                              <div>
                                <div className="font-bold text-slate-900 flex items-center space-x-1.5">
                                  <span>{u.fullName}</span>
                                  {isSelf && (
                                    <span className="px-1.5 py-0.2 rounded bg-purple-100 text-purple-800 text-[10px] font-bold">
                                      YOU
                                    </span>
                                  )}
                                </div>
                                <div className="text-[11px] text-slate-400">
                                  Joined {new Date(u.createdAt).toLocaleDateString()}
                                </div>
                              </div>
                            </div>
                          </td>

                          <td className="py-3.5 px-4 space-y-0.5">
                            <div>{u.email}</div>
                            <div className="text-slate-400">{u.phone}</div>
                          </td>

                          <td className="py-3.5 px-4">
                            <span
                              className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                                u.role === 'ADMIN'
                                  ? 'bg-purple-100 text-purple-800'
                                  : u.role === 'ARTISAN'
                                  ? 'bg-blue-100 text-blue-800'
                                  : 'bg-slate-100 text-slate-800'
                              }`}
                            >
                              {u.role}
                            </span>
                          </td>

                          <td className="py-3.5 px-4">
                            {u.artisanProfile ? (
                              <div className="space-y-0.5">
                                <div className="font-semibold text-slate-900">
                                  {u.artisanProfile.category?.name || 'Unassigned'}
                                </div>
                                <span
                                  className={`inline-block px-1.5 py-0.2 rounded text-[10px] font-bold ${
                                    u.artisanProfile.verificationStatus === 'APPROVED'
                                      ? 'bg-emerald-100 text-emerald-800'
                                      : 'bg-amber-100 text-amber-800'
                                  }`}
                                >
                                  {u.artisanProfile.verificationStatus}
                                </span>
                              </div>
                            ) : (
                              <span className="text-slate-400 italic">None</span>
                            )}
                          </td>

                          <td className="py-3.5 px-4">
                            <span
                              className={`inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                                u.isActive
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : 'bg-red-50 text-red-700'
                              }`}
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${
                                  u.isActive ? 'bg-emerald-500' : 'bg-red-500'
                                }`}
                              />
                              <span>{u.isActive ? 'Active' : 'Deactivated'}</span>
                            </span>
                          </td>

                          <td className="py-3.5 px-5 text-right">
                            <button
                              onClick={() => handleToggleUserStatus(u)}
                              disabled={isSelf}
                              title={
                                isSelf
                                  ? 'You cannot deactivate your own administrative account'
                                  : u.isActive
                                  ? 'Deactivate User Account'
                                  : 'Reactivate User Account'
                              }
                              className={`inline-flex items-center space-x-1 px-3 py-1.5 rounded-xl font-semibold transition-colors ${
                                isSelf
                                  ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                                  : u.isActive
                                  ? 'bg-red-50 hover:bg-red-100 text-red-700'
                                  : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700'
                              }`}
                            >
                              {u.isActive ? (
                                <>
                                  <UserX className="w-3.5 h-3.5" />
                                  <span>Deactivate</span>
                                </>
                              ) : (
                                <>
                                  <UserCheck className="w-3.5 h-3.5" />
                                  <span>Reactivate</span>
                                </>
                              )}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: CATEGORY MANAGEMENT */}
      {activeTab === 'categories' && (
        <div className="space-y-6 animate-fade-in">
          {/* Header & Add Button */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200/80 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900 font-['Outfit']">
                Vocational Trade Categories
              </h2>
              <p className="text-xs text-slate-500">
                Standardize artisanal skills and vocational specialties across Rwanda.
              </p>
            </div>

            <button
              onClick={() =>
                setCategoryModal({
                  isOpen: true,
                  isEdit: false,
                  category: null,
                  name: '',
                  slug: '',
                  description: '',
                  icon: 'Briefcase',
                  isActive: true,
                })
              }
              className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold shadow-xs transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Add Category</span>
            </button>
          </div>

          {loadingCategories ? (
            <div className="p-12 text-center text-slate-400">
              <RefreshCw className="w-8 h-8 animate-spin mx-auto mb-2 text-purple-600" />
              <p className="text-sm font-medium">Loading trade categories...</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {categories.map((cat) => (
                <div
                  key={cat.id}
                  className={`p-5 rounded-2xl border transition-all ${
                    cat.isActive
                      ? 'bg-white border-slate-200/80 shadow-xs'
                      : 'bg-slate-50 border-slate-200 opacity-75'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div className="p-2.5 bg-purple-50 text-purple-700 rounded-xl">
                      <Wrench className="w-5 h-5" />
                    </div>
                    <div className="flex items-center space-x-1">
                      <button
                        onClick={() =>
                          setCategoryModal({
                            isOpen: true,
                            isEdit: true,
                            category: cat,
                            name: cat.name,
                            slug: cat.slug,
                            description: cat.description || '',
                            icon: cat.icon || 'Briefcase',
                            isActive: cat.isActive,
                          })
                        }
                        className="p-1.5 text-slate-400 hover:text-purple-600 hover:bg-purple-50 rounded-lg transition-colors"
                        title="Edit Category"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteCategory(cat)}
                        className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        title="Delete / Deactivate Category"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="mt-3 space-y-1">
                    <div className="flex items-center space-x-2">
                      <h3 className="text-sm font-bold text-slate-900">{cat.name}</h3>
                      {!cat.isActive && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-200 text-slate-700">
                          INACTIVE
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 line-clamp-2">
                      {cat.description || 'No trade description provided.'}
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-400">
                    <span>Slug: <code className="text-slate-600">{cat.slug}</code></span>
                    <span className="font-semibold text-slate-700">
                      {cat._count?.artisanProfiles || 0} Artisans
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 5: REVIEW MODERATION */}
      {activeTab === 'reviews' && (
        <div className="space-y-6 animate-fade-in">
          {/* Header & Filter */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200/80 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900 font-['Outfit']">
                Review Moderation
              </h2>
              <p className="text-xs text-slate-500">
                Audit client feedback and hide inappropriate or abusive reviews. Ratings recalculate automatically.
              </p>
            </div>

            <div className="flex items-center space-x-2">
              <span className="text-xs font-medium text-slate-500">Filter:</span>
              <select
                value={reviewFilter}
                onChange={(e) => setReviewFilter(e.target.value)}
                className="text-xs rounded-xl border-slate-200 bg-slate-50 py-2 px-3 focus:ring-purple-500 focus:border-purple-500 font-medium"
              >
                <option value="ALL">All Reviews</option>
                <option value="VISIBLE">Visible Only</option>
                <option value="HIDDEN">Hidden Only</option>
              </select>
            </div>
          </div>

          {loadingReviews ? (
            <div className="p-12 text-center text-slate-400">
              <RefreshCw className="w-8 h-8 animate-spin mx-auto mb-2 text-purple-600" />
              <p className="text-sm font-medium">Fetching reviews for moderation...</p>
            </div>
          ) : reviews.length === 0 ? (
            <div className="p-12 text-center bg-white rounded-3xl border border-slate-200">
              <Star className="w-8 h-8 text-slate-400 mx-auto mb-2" />
              <p className="text-sm font-medium text-slate-600">No reviews found matching filter.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {reviews.map((r) => (
                <div
                  key={r.id}
                  className={`p-5 rounded-2xl border transition-all ${
                    r.isHidden
                      ? 'bg-red-50/40 border-red-200'
                      : 'bg-white border-slate-200/80 shadow-xs'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
                    <div className="flex items-center space-x-3">
                      <Avatar src={r.client?.avatarUrl} name={r.client?.fullName} size="sm" />
                      <div>
                        <div className="text-xs font-bold text-slate-900">
                          {r.client?.fullName}{' '}
                          <span className="font-normal text-slate-400">reviewed</span>{' '}
                          {r.artisanProfile?.user?.fullName} ({r.artisanProfile?.category?.name})
                        </div>
                        <div className="text-[11px] text-slate-400">
                          Booking #{r.booking?.bookingNumber} • {new Date(r.createdAt).toLocaleDateString()}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center space-x-3">
                      {/* Rating Stars */}
                      <div className="flex items-center space-x-1">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            className={`w-3.5 h-3.5 ${
                              star <= r.rating
                                ? 'text-amber-500 fill-amber-500'
                                : 'text-slate-200'
                            }`}
                          />
                        ))}
                      </div>

                      {/* Moderation Button */}
                      <button
                        onClick={() =>
                          setReviewModal({
                            isOpen: true,
                            review: r,
                            reason: r.hiddenReason || '',
                          })
                        }
                        className={`inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                          r.isHidden
                            ? 'bg-slate-800 hover:bg-slate-900 text-white'
                            : 'bg-red-50 hover:bg-red-100 text-red-700'
                        }`}
                      >
                        {r.isHidden ? (
                          <>
                            <Eye className="w-3.5 h-3.5" />
                            <span>Unhide Review</span>
                          </>
                        ) : (
                          <>
                            <EyeOff className="w-3.5 h-3.5" />
                            <span>Hide Review</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  <p className="mt-3 text-xs text-slate-700 leading-relaxed font-medium">
                    "{r.comment || 'No written comment.'}"
                  </p>

                  {r.isHidden && (
                    <div className="mt-3 p-2.5 rounded-xl bg-red-100/70 text-red-900 text-[11px] flex items-center space-x-2">
                      <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
                      <span>
                        <strong>Hidden from public profile.</strong> Reason: {r.hiddenReason || 'Policy violation'}
                      </span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* --- MODALS --- */}

      {/* 1. Artisan Verification Modal */}
      {artisanModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900 font-['Outfit']">
                {artisanModal.action === 'APPROVE' ? 'Approve Artisan Profile' : 'Reject Artisan Profile'}
              </h3>
              <button
                onClick={() => setArtisanModal({ isOpen: false, artisan: null, action: 'APPROVE', reason: '' })}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-600">
              {artisanModal.action === 'APPROVE'
                ? `Are you sure you want to approve ${artisanModal.artisan?.user?.fullName}? Their profile will become publicly visible and indexable in directory search.`
                : `Specify the rejection reason for ${artisanModal.artisan?.user?.fullName}. They will receive an in-app notification detailing what credentials need to be updated.`}
            </p>

            <form onSubmit={handleArtisanVerificationSubmit} className="space-y-4">
              {artisanModal.action === 'REJECT' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Rejection Reason (Required, min 5 chars)
                  </label>
                  <textarea
                    required
                    minLength={5}
                    rows={3}
                    value={artisanModal.reason}
                    onChange={(e) => setArtisanModal({ ...artisanModal, reason: e.target.value })}
                    placeholder="e.g. National ID photo is blurry, vocational certificate could not be verified with RTB..."
                    className="w-full text-xs rounded-xl border-slate-200 p-3 focus:ring-purple-500 focus:border-purple-500"
                  />
                </div>
              )}

              <div className="flex items-center justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setArtisanModal({ isOpen: false, artisan: null, action: 'APPROVE', reason: '' })}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className={`px-5 py-2 rounded-xl text-xs font-semibold text-white shadow-xs ${
                    artisanModal.action === 'APPROVE'
                      ? 'bg-emerald-600 hover:bg-emerald-700'
                      : 'bg-red-600 hover:bg-red-700'
                  }`}
                >
                  Confirm {artisanModal.action === 'APPROVE' ? 'Approval' : 'Rejection'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 2. Certificate Review Modal */}
      {certModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900 font-['Outfit']">
                {certModal.action === 'APPROVE' ? 'Approve Certificate' : 'Reject Certificate'}
              </h3>
              <button
                onClick={() => setCertModal({ isOpen: false, cert: null, action: 'APPROVE', reason: '' })}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-600">
              Certificate: <strong className="text-slate-900">{certModal.cert?.title}</strong> ({certModal.cert?.issuingOrg})
            </p>

            <form onSubmit={handleCertificateVerificationSubmit} className="space-y-4">
              {certModal.action === 'REJECT' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Rejection Reason (Required, min 5 chars)
                  </label>
                  <textarea
                    required
                    minLength={5}
                    rows={3}
                    value={certModal.reason}
                    onChange={(e) => setCertModal({ ...certModal, reason: e.target.value })}
                    placeholder="e.g. Expired certification, document unreadable, missing official RTB seal..."
                    className="w-full text-xs rounded-xl border-slate-200 p-3 focus:ring-purple-500 focus:border-purple-500"
                  />
                </div>
              )}

              <div className="flex items-center justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCertModal({ isOpen: false, cert: null, action: 'APPROVE', reason: '' })}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className={`px-5 py-2 rounded-xl text-xs font-semibold text-white shadow-xs ${
                    certModal.action === 'APPROVE'
                      ? 'bg-emerald-600 hover:bg-emerald-700'
                      : 'bg-red-600 hover:bg-red-700'
                  }`}
                >
                  Confirm {certModal.action === 'APPROVE' ? 'Approval' : 'Rejection'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 3. Category Add/Edit Modal */}
      {categoryModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900 font-['Outfit']">
                {categoryModal.isEdit ? 'Edit Category' : 'Create New Trade Category'}
              </h3>
              <button
                onClick={() =>
                  setCategoryModal({
                    isOpen: false,
                    isEdit: false,
                    category: null,
                    name: '',
                    slug: '',
                    description: '',
                    icon: 'Briefcase',
                    isActive: true,
                  })
                }
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveCategory} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Category Name *</label>
                <input
                  type="text"
                  required
                  value={categoryModal.name}
                  onChange={(e) => setCategoryModal({ ...categoryModal, name: e.target.value })}
                  placeholder="e.g. Masonry & Bricklaying"
                  className="w-full text-xs rounded-xl border-slate-200 p-2.5 focus:ring-purple-500 focus:border-purple-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  URL Slug (Optional, auto-generated from name)
                </label>
                <input
                  type="text"
                  value={categoryModal.slug}
                  onChange={(e) => setCategoryModal({ ...categoryModal, slug: e.target.value })}
                  placeholder="e.g. masonry-bricklaying"
                  className="w-full text-xs rounded-xl border-slate-200 p-2.5 focus:ring-purple-500 focus:border-purple-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Icon Name (Lucide icon)</label>
                <input
                  type="text"
                  value={categoryModal.icon}
                  onChange={(e) => setCategoryModal({ ...categoryModal, icon: e.target.value })}
                  placeholder="e.g. Wrench, Hammer, Zap, Scissors..."
                  className="w-full text-xs rounded-xl border-slate-200 p-2.5 focus:ring-purple-500 focus:border-purple-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Description</label>
                <textarea
                  rows={3}
                  value={categoryModal.description}
                  onChange={(e) => setCategoryModal({ ...categoryModal, description: e.target.value })}
                  placeholder="Brief description of the skills and services..."
                  className="w-full text-xs rounded-xl border-slate-200 p-2.5 focus:ring-purple-500 focus:border-purple-500"
                />
              </div>

              {categoryModal.isEdit && (
                <div className="flex items-center space-x-2 pt-1">
                  <input
                    type="checkbox"
                    id="catIsActive"
                    checked={categoryModal.isActive}
                    onChange={(e) => setCategoryModal({ ...categoryModal, isActive: e.target.checked })}
                    className="rounded border-slate-300 text-purple-600 focus:ring-purple-500"
                  />
                  <label htmlFor="catIsActive" className="text-xs font-semibold text-slate-700">
                    Category is Active (visible to artisans & clients)
                  </label>
                </div>
              )}

              <div className="flex items-center justify-end space-x-2 pt-3">
                <button
                  type="button"
                  onClick={() =>
                    setCategoryModal({
                      isOpen: false,
                      isEdit: false,
                      category: null,
                      name: '',
                      slug: '',
                      description: '',
                      icon: 'Briefcase',
                      isActive: true,
                    })
                  }
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-xs font-semibold text-white bg-purple-600 hover:bg-purple-700 shadow-xs"
                >
                  {categoryModal.isEdit ? 'Save Changes' : 'Create Category'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 4. Review Moderation Modal */}
      {reviewModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900 font-['Outfit']">
                {reviewModal.review?.isHidden ? 'Unhide Review' : 'Hide Inappropriate Review'}
              </h3>
              <button
                onClick={() => setReviewModal({ isOpen: false, review: null, reason: '' })}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-600">
              {reviewModal.review?.isHidden
                ? 'Unhiding this review will restore it to the public artisan profile and recalculate their average rating.'
                : 'Hiding this review will remove it from public view and recalculate the artisan’s rating atomically.'}
            </p>

            <form onSubmit={handleReviewModerationSubmit} className="space-y-4">
              {!reviewModal.review?.isHidden && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Moderation Reason
                  </label>
                  <textarea
                    rows={3}
                    value={reviewModal.reason}
                    onChange={(e) => setReviewModal({ ...reviewModal, reason: e.target.value })}
                    placeholder="e.g. Abusive language, off-topic spam, defamatory content..."
                    className="w-full text-xs rounded-xl border-slate-200 p-3 focus:ring-purple-500 focus:border-purple-500"
                  />
                </div>
              )}

              <div className="flex items-center justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setReviewModal({ isOpen: false, review: null, reason: '' })}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className={`px-5 py-2 rounded-xl text-xs font-semibold text-white shadow-xs ${
                    reviewModal.review?.isHidden
                      ? 'bg-slate-900 hover:bg-black'
                      : 'bg-red-600 hover:bg-red-700'
                  }`}
                >
                  Confirm {reviewModal.review?.isHidden ? 'Unhide' : 'Hide'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
