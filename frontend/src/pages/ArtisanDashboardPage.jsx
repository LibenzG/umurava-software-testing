import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  getMyArtisanProfile,
  updateMyArtisanProfile,
  uploadPortfolioImage,
  deletePortfolioImage,
  uploadCertificate,
  getCategories,
} from '../api/artisan.api';
import {
  getBookings,
  updateBookingStatus,
  getMyAvailability,
  updateWeeklySlots,
  createDateExclusion,
  deleteDateExclusion,
  confirmCashPayment,
} from '../api/booking.api';
import Avatar from '../components/common/Avatar';
import BookingChatModal from '../components/BookingChatModal';
import {
  Wrench,
  ShieldCheck,
  Clock,
  MapPin,
  Star,
  Coins,
  Image as ImageIcon,
  FileText,
  CheckCircle2,
  AlertTriangle,
  Upload,
  Trash2,
  Save,
  Plus,
  AlertCircle,
  Calendar,
  CalendarOff,
  Phone,
  Check,
  X,
  Play,
  CheckCheck,
  Ban,
  Info,
  Banknote,
  MessageSquare,
} from 'lucide-react';

const ALL_DISTRICTS = [
  'Gasabo', 'Kicukiro', 'Nyarugenge',
  'Burera', 'Gakenke', 'Gicumbi', 'Musanze', 'Rulindo',
  'Gisagara', 'Huye', 'Kamonyi', 'Muhanga', 'Nyamagabe', 'Nyanza', 'Nyaruguru', 'Ruhango',
  'Bugesera', 'Gatsibo', 'Kayonza', 'Kirehe', 'Ngoma', 'Nyagatare', 'Rwamagana',
  'Karongi', 'Ngororero', 'Nyabihu', 'Nyamasheke', 'Rubavu', 'Rusizi', 'Rutsiro'
];

const DAYS_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const STATUS_BADGES = {
  PENDING: { bg: 'bg-amber-100 text-amber-800 border-amber-200', label: 'Pending Approval' },
  ACCEPTED: { bg: 'bg-blue-100 text-blue-800 border-blue-200', label: 'Accepted' },
  IN_PROGRESS: { bg: 'bg-purple-100 text-purple-800 border-purple-200', label: 'In Progress' },
  COMPLETED: { bg: 'bg-emerald-100 text-emerald-800 border-emerald-200', label: 'Completed' },
  CANCELLED: { bg: 'bg-rose-100 text-rose-800 border-rose-200', label: 'Cancelled' },
  DECLINED: { bg: 'bg-slate-100 text-slate-700 border-slate-200', label: 'Declined' },
};

export default function ArtisanDashboardPage() {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'bookings' | 'availability' | 'profile' | 'portfolio' | 'certificates'

  // ==========================================
  // BOOKING REQUESTS STATE
  // ==========================================
  const [bookings, setBookings] = useState([]);
  const [bookingsLoading, setBookingsLoading] = useState(false);
  const [bookingFilterStatus, setBookingFilterStatus] = useState('');
  const [actionLoadingId, setActionLoadingId] = useState(null);
  const [declineModal, setDeclineModal] = useState({ isOpen: false, bookingId: null, reason: '' });
  const [chatBooking, setChatBooking] = useState(null);
  const [confirmingCashId, setConfirmingCashId] = useState(null);

  // ==========================================
  // AVAILABILITY STATE (Weekly slots + days off)
  // ==========================================
  const [scheduleSlots, setScheduleSlots] = useState(
    DAYS_NAMES.map((name, index) => ({
      dayOfWeek: index,
      dayName: name,
      isAvailable: index >= 1 && index <= 6, // Mon - Sat default true
      startTime: index === 6 ? '09:00' : '08:00',
      endTime: index === 6 ? '14:00' : '17:00',
    }))
  );
  const [dateExclusions, setDateExclusions] = useState([]);
  const [newExclusionDate, setNewExclusionDate] = useState('');
  const [newExclusionReason, setNewExclusionReason] = useState('');
  const [savingSlots, setSavingSlots] = useState(false);
  const [savingExclusion, setSavingExclusion] = useState(false);
  const [availSuccessMsg, setAvailSuccessMsg] = useState('');
  const [availErrorMsg, setAvailErrorMsg] = useState('');

  // ==========================================
  // PROFILE EDIT FORM STATE
  // ==========================================
  const [editForm, setEditForm] = useState({
    bio: '',
    yearsOfExperience: 0,
    district: 'Gasabo',
    sector: '',
    address: '',
    priceType: 'HOURLY',
    startingPrice: 0,
    categoryId: '',
    nationalIdNumber: '',
  });
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileSuccessMsg, setProfileSuccessMsg] = useState('');
  const [profileErrorMsg, setProfileErrorMsg] = useState('');

  // ==========================================
  // PORTFOLIO UPLOAD STATE
  // ==========================================
  const [portfolioFile, setPortfolioFile] = useState(null);
  const [portfolioTitle, setPortfolioTitle] = useState('');
  const [portfolioCaption, setPortfolioCaption] = useState('');
  const [portfolioUploading, setPortfolioUploading] = useState(false);
  const [portfolioMsg, setPortfolioMsg] = useState({ type: '', text: '' });

  // ==========================================
  // CERTIFICATE UPLOAD STATE
  // ==========================================
  const [certFile, setCertFile] = useState(null);
  const [certTitle, setCertTitle] = useState('');
  const [certIssuingOrg, setCertIssuingOrg] = useState('');
  const [certIssueYear, setCertIssueYear] = useState('');
  const [certUploading, setCertUploading] = useState(false);
  const [certMsg, setCertMsg] = useState({ type: '', text: '' });

  // Load artisan profile & categories
  const loadProfile = async () => {
    try {
      const [profileRes, catRes] = await Promise.all([
        getMyArtisanProfile(),
        getCategories(),
      ]);

      if (profileRes.success && profileRes.data) {
        const data = profileRes.data;
        setProfile(data);
        setEditForm({
          bio: data.bio || '',
          yearsOfExperience: data.yearsOfExperience || 0,
          district: data.district || 'Gasabo',
          sector: data.sector || '',
          address: data.address || '',
          priceType: data.priceType || 'HOURLY',
          startingPrice: data.startingPrice || 0,
          categoryId: data.categoryId || '',
          nationalIdNumber: data.nationalIdNumber || '',
        });
      }

      if (catRes.success && catRes.data) {
        setCategories(catRes.data);
      }
    } catch (err) {
      console.error('Failed to load artisan dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  // Load Bookings
  const loadBookings = async () => {
    setBookingsLoading(true);
    try {
      const params = {};
      if (bookingFilterStatus) params.status = bookingFilterStatus;
      const res = await getBookings(params);
      if (res.success && res.data) {
        setBookings(res.data.bookings || []);
      }
    } catch (err) {
      console.error('Failed to load bookings:', err);
    } finally {
      setBookingsLoading(false);
    }
  };

  // Load Availability Schedule
  const loadAvailability = async () => {
    try {
      const res = await getMyAvailability();
      if (res.success && res.data) {
        const { weeklySlots, dateExclusions: excls } = res.data;
        if (weeklySlots?.length > 0) {
          setScheduleSlots((prev) =>
            prev.map((day) => {
              const matching = weeklySlots.find((s) => s.dayOfWeek === day.dayOfWeek);
              if (matching) {
                return {
                  ...day,
                  isAvailable: matching.isAvailable,
                  startTime: matching.startTime,
                  endTime: matching.endTime,
                };
              }
              return { ...day, isAvailable: false };
            })
          );
        }
        setDateExclusions(excls || []);
      }
    } catch (err) {
      console.error('Failed to load availability:', err);
    }
  };

  useEffect(() => {
    loadProfile();
    loadBookings();
    loadAvailability();
  }, []);

  useEffect(() => {
    if (activeTab === 'bookings') {
      loadBookings();
    }
  }, [activeTab, bookingFilterStatus]);

  // Handle Booking Status Transitions
  const handleBookingAction = async (bookingId, newStatus, reason = '') => {
    setActionLoadingId(bookingId);
    try {
      const payload = { status: newStatus };
      if (reason) payload.reason = reason;

      const res = await updateBookingStatus(bookingId, payload);
      if (res.success) {
        setBookings((prev) =>
          prev.map((b) => (b.id === bookingId ? { ...b, status: newStatus } : b))
        );
        if (declineModal.isOpen) {
          setDeclineModal({ isOpen: false, bookingId: null, reason: '' });
        }
      }
    } catch (err) {
      alert(err.message || 'Failed to update booking status.');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleConfirmCash = async (bookingId) => {
    setConfirmingCashId(bookingId);
    try {
      const res = await confirmCashPayment(bookingId);
      if (res?.success) {
        await loadBookings();
      }
    } catch (err) {
      alert(err?.message || 'Failed to confirm cash receipt');
    } finally {
      setConfirmingCashId(null);
    }
  };

  // Handle Weekly Slots Save
  const handleSaveWeeklySlots = async (e) => {
    e.preventDefault();
    setSavingSlots(true);
    setAvailSuccessMsg('');
    setAvailErrorMsg('');

    try {
      const activeSlotsToSave = scheduleSlots.map((s) => ({
        dayOfWeek: s.dayOfWeek,
        startTime: s.startTime,
        endTime: s.endTime,
        isAvailable: s.isAvailable,
      }));

      const res = await updateWeeklySlots(activeSlotsToSave);
      if (res.success) {
        setAvailSuccessMsg('Weekly working schedule saved successfully!');
        setTimeout(() => setAvailSuccessMsg(''), 4000);
      }
    } catch (err) {
      setAvailErrorMsg(err.message || 'Failed to save weekly schedule.');
    } finally {
      setSavingSlots(false);
    }
  };

  // Handle Day Off (Date Exclusion) Add
  const handleAddDayOff = async (e) => {
    e.preventDefault();
    if (!newExclusionDate) return;

    setSavingExclusion(true);
    setAvailSuccessMsg('');
    setAvailErrorMsg('');

    try {
      const res = await createDateExclusion({
        date: newExclusionDate,
        reason: newExclusionReason.trim() || 'Day off',
      });
      if (res.success && res.data) {
        setDateExclusions((prev) => [...prev, res.data]);
        setNewExclusionDate('');
        setNewExclusionReason('');
        setAvailSuccessMsg('Day off added to calendar!');
        setTimeout(() => setAvailSuccessMsg(''), 4000);
      }
    } catch (err) {
      setAvailErrorMsg(err.message || 'Failed to add day off.');
    } finally {
      setSavingExclusion(false);
    }
  };

  // Handle Day Off Delete
  const handleDeleteDayOff = async (id) => {
    try {
      const res = await deleteDateExclusion(id);
      if (res.success) {
        setDateExclusions((prev) => prev.filter((d) => d.id !== id));
      }
    } catch (err) {
      alert(err.message || 'Failed to remove day off.');
    }
  };

  // Profile Save
  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setProfileSaving(true);
    setProfileSuccessMsg('');
    setProfileErrorMsg('');

    try {
      const res = await updateMyArtisanProfile({
        ...editForm,
        yearsOfExperience: Number(editForm.yearsOfExperience),
        startingPrice: Number(editForm.startingPrice),
      });

      if (res.success && res.data) {
        setProfile((prev) => ({ ...prev, ...res.data }));
        setProfileSuccessMsg('Profile updated successfully!');
        setTimeout(() => setProfileSuccessMsg(''), 4000);
      }
    } catch (err) {
      setProfileErrorMsg(err.message || 'Failed to update profile.');
    } finally {
      setProfileSaving(false);
    }
  };

  // Portfolio Upload
  const handlePortfolioUpload = async (e) => {
    e.preventDefault();
    if (!portfolioFile) {
      setPortfolioMsg({ type: 'error', text: 'Please select an image file to upload.' });
      return;
    }

    setPortfolioUploading(true);
    setPortfolioMsg({ type: '', text: '' });

    const formData = new FormData();
    formData.append('image', portfolioFile);
    if (portfolioTitle.trim()) formData.append('title', portfolioTitle.trim());
    if (portfolioCaption.trim()) formData.append('caption', portfolioCaption.trim());

    try {
      const res = await uploadPortfolioImage(formData);
      if (res.success && res.data) {
        setPortfolioMsg({ type: 'success', text: 'Portfolio image uploaded successfully!' });
        setPortfolioFile(null);
        setPortfolioTitle('');
        setPortfolioCaption('');
        loadProfile();
      }
    } catch (err) {
      setPortfolioMsg({ type: 'error', text: err.message || 'Upload failed.' });
    } finally {
      setPortfolioUploading(false);
    }
  };

  // Portfolio Delete
  const handlePortfolioDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this portfolio photo?')) return;
    try {
      const res = await deletePortfolioImage(id);
      if (res.success) {
        loadProfile();
      }
    } catch (err) {
      alert(err.message || 'Failed to delete photo.');
    }
  };

  // Certificate Upload
  const handleCertUpload = async (e) => {
    e.preventDefault();
    if (!certFile || !certTitle.trim()) {
      setCertMsg({ type: 'error', text: 'Please provide certificate file and title.' });
      return;
    }

    setCertUploading(true);
    setCertMsg({ type: '', text: '' });

    const formData = new FormData();
    formData.append('file', certFile);
    formData.append('title', certTitle.trim());
    if (certIssuingOrg.trim()) formData.append('issuingOrg', certIssuingOrg.trim());
    if (certIssueYear) formData.append('issueYear', certIssueYear);

    try {
      const res = await uploadCertificate(formData);
      if (res.success && res.data) {
        setCertMsg({
          type: 'success',
          text: 'Certificate submitted! It is now queued for Admin approval.',
        });
        setCertFile(null);
        setCertTitle('');
        setCertIssuingOrg('');
        setCertIssueYear('');
        loadProfile();
      }
    } catch (err) {
      setCertMsg({ type: 'error', text: err.message || 'Upload failed.' });
    } finally {
      setCertUploading(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 text-center space-y-4">
        <div className="w-12 h-12 border-4 border-rwanda-green/30 border-t-rwanda-green rounded-full animate-spin mx-auto"></div>
        <p className="text-sm text-slate-500 font-medium">Loading your artisan portal...</p>
      </div>
    );
  }

  const isApproved = profile?.verificationStatus === 'APPROVED';
  const pendingRequestsCount = bookings.filter((b) => b.status === 'PENDING').length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      
      {/* Top Welcome Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-slate-900 via-emerald-950 to-slate-900 text-white p-8 sm:p-10 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex flex-col sm:flex-row sm:items-center space-y-4 sm:space-y-0 sm:space-x-5">
          <Avatar
            src={user?.avatarUrl}
            name={user?.fullName}
            size="xl"
            className="w-20 h-20 !rounded-3xl ring-4 ring-emerald-500/30 shadow-lg"
          />
          <div className="space-y-1.5">
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-semibold">
              <Wrench className="w-3.5 h-3.5 text-rwanda-yellow" />
              <span>Artisan Management Portal</span>
            </div>
            <h1 className="text-3xl font-extrabold font-['Outfit']">
              {user?.fullName || 'Artisan Hub'}
            </h1>
            <p className="text-slate-300 text-sm max-w-xl">
              {profile?.category?.name || 'Skilled Tradesperson'} • {profile?.district}, {profile?.sector}
            </p>
          </div>
        </div>

        {/* Masked National ID Display */}
        <div className="p-4 bg-white/10 backdrop-blur-md rounded-2xl border border-white/15 text-xs space-y-1">
          <span className="text-slate-400 font-semibold uppercase tracking-wider block">
            National ID (Confidential)
          </span>
          <span className="font-mono text-white font-bold text-sm tracking-widest block">
            {profile?.maskedNationalId || '1199*********123'}
          </span>
          <span className="text-[10px] text-emerald-400">Masked for privacy</span>
        </div>
      </div>

      {/* Verification Status Alert */}
      {isApproved ? (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center space-x-3 shadow-xs">
          <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />
          <div>
            <strong className="block text-sm font-bold font-['Outfit']">Approved & Publicly Visible</strong>
            <p className="text-emerald-700 mt-0.5">
              Your profile is verified and active in Kigali's search results. Clients can view your portfolio and book your services.
            </p>
          </div>
        </div>
      ) : (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center space-x-3 shadow-xs">
          <AlertTriangle className="w-6 h-6 text-amber-600 shrink-0" />
          <div>
            <strong className="block text-sm font-bold font-['Outfit']">Account Verification In Progress</strong>
            <p className="text-amber-800 mt-0.5">
              Your RTB certificates and National ID are in the administrative audit queue. Upload documents below to expedite verification.
            </p>
          </div>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex border-b border-slate-200 text-sm font-bold overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setActiveTab('overview')}
          className={`pb-3 px-4 border-b-2 whitespace-nowrap transition-all ${
            activeTab === 'overview'
              ? 'border-rwanda-green text-rwanda-green'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Overview & Metrics
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('bookings')}
          className={`pb-3 px-4 border-b-2 whitespace-nowrap transition-all flex items-center space-x-2 ${
            activeTab === 'bookings'
              ? 'border-rwanda-green text-rwanda-green'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <span>Booking Requests</span>
          {pendingRequestsCount > 0 && (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-500 text-white animate-pulse">
              {pendingRequestsCount} new
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('availability')}
          className={`pb-3 px-4 border-b-2 whitespace-nowrap transition-all ${
            activeTab === 'availability'
              ? 'border-rwanda-green text-rwanda-green'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Working Hours & Days Off
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('profile')}
          className={`pb-3 px-4 border-b-2 whitespace-nowrap transition-all ${
            activeTab === 'profile'
              ? 'border-rwanda-green text-rwanda-green'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Edit Profile & Pricing
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('portfolio')}
          className={`pb-3 px-4 border-b-2 whitespace-nowrap transition-all ${
            activeTab === 'portfolio'
              ? 'border-rwanda-green text-rwanda-green'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Portfolio ({profile?.portfolioImages?.length || 0}/10)
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('certificates')}
          className={`pb-3 px-4 border-b-2 whitespace-nowrap transition-all ${
            activeTab === 'certificates'
              ? 'border-rwanda-green text-rwanda-green'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Certifications ({profile?.certificates?.length || 0})
        </button>
      </div>

      {/* ==========================================
          TAB 1: OVERVIEW & METRICS
         ========================================== */}
      {activeTab === 'overview' && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="p-6 bg-white rounded-2xl border border-slate-200/80 shadow-xs space-y-2">
              <div className="flex items-center justify-between text-slate-400">
                <span className="text-xs font-bold uppercase tracking-wider">Starting Rate</span>
                <Coins className="w-5 h-5 text-rwanda-yellow" />
              </div>
              <p className="text-2xl font-black text-slate-900 font-['Outfit']">
                {profile?.startingPrice ? `${profile.startingPrice.toLocaleString()} RWF` : 'Set Rate'}
              </p>
              <span className="text-[11px] text-slate-500 font-medium">
                {profile?.priceType === 'HOURLY' ? 'Hourly standard rate' : 'Fixed project baseline'}
              </span>
            </div>

            <div className="p-6 bg-white rounded-2xl border border-slate-200/80 shadow-xs space-y-2">
              <div className="flex items-center justify-between text-slate-400">
                <span className="text-xs font-bold uppercase tracking-wider">Rating & Reviews</span>
                <Star className="w-5 h-5 text-amber-500" />
              </div>
              <p className="text-2xl font-black text-slate-900 font-['Outfit']">
                {profile?.averageRating ? profile.averageRating.toFixed(1) : '5.0'} / 5.0
              </p>
              <span className="text-[11px] text-slate-500 font-medium">
                From {profile?.totalReviews || 0} client reviews
              </span>
            </div>

            <div className="p-6 bg-white rounded-2xl border border-slate-200/80 shadow-xs space-y-2">
              <div className="flex items-center justify-between text-slate-400">
                <span className="text-xs font-bold uppercase tracking-wider">Experience</span>
                <Clock className="w-5 h-5 text-blue-600" />
              </div>
              <p className="text-2xl font-black text-slate-900 font-['Outfit']">
                {profile?.yearsOfExperience || 0} Years
              </p>
              <span className="text-[11px] text-slate-500 font-medium">
                In {profile?.category?.name || 'Trade'}
              </span>
            </div>

            <div className="p-6 bg-white rounded-2xl border border-slate-200/80 shadow-xs space-y-2">
              <div className="flex items-center justify-between text-slate-400">
                <span className="text-xs font-bold uppercase tracking-wider">New Requests</span>
                <Calendar className="w-5 h-5 text-purple-600" />
              </div>
              <p className="text-2xl font-black text-slate-900 font-['Outfit']">
                {pendingRequestsCount}
              </p>
              <span className="text-[11px] text-slate-500 font-medium">
                Awaiting your response
              </span>
            </div>
          </div>
        </div>
      )}

      {/* ==========================================
          TAB 2: BOOKING REQUESTS (Accept / Decline / Start / Complete)
         ========================================== */}
      {activeTab === 'bookings' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-bold text-slate-900 font-['Outfit']">
                Client Booking Requests ({bookings.length})
              </h3>
              <p className="text-xs text-slate-500">
                Manage incoming appointments, accept requests, and update work progress.
              </p>
            </div>

            {/* Filter buttons */}
            <div className="flex items-center space-x-1.5 overflow-x-auto pb-1">
              {['', 'PENDING', 'ACCEPTED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setBookingFilterStatus(st)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                    bookingFilterStatus === st
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {st || 'All'}
                </button>
              ))}
            </div>
          </div>

          {bookingsLoading && (
            <div className="py-16 text-center space-y-3">
              <div className="w-8 h-8 border-3 border-rwanda-green/30 border-t-rwanda-green rounded-full animate-spin mx-auto"></div>
              <p className="text-xs text-slate-400">Loading booking requests...</p>
            </div>
          )}

          {!bookingsLoading && bookings.length === 0 && (
            <div className="py-16 text-center bg-white rounded-3xl border border-slate-200/80 p-8 space-y-3">
              <Calendar className="w-12 h-12 text-slate-300 mx-auto" />
              <h4 className="font-bold text-slate-800 text-sm">No Booking Requests</h4>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                {bookingFilterStatus
                  ? `No bookings matching "${bookingFilterStatus}".`
                  : 'You do not have any incoming booking requests yet.'}
              </p>
            </div>
          )}

          {!bookingsLoading && bookings.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {bookings.map((booking) => {
                const badge = STATUS_BADGES[booking.status] || STATUS_BADGES.PENDING;
                const dateStr = new Date(booking.scheduledDate).toISOString().split('T')[0];
                const isAccepted = ['ACCEPTED', 'IN_PROGRESS', 'COMPLETED'].includes(booking.status);
                const isActionLoading = actionLoadingId === booking.id;

                return (
                  <div
                    key={booking.id}
                    className="bg-white rounded-3xl border border-slate-200/90 p-6 shadow-xs space-y-4 hover:border-emerald-500/40 transition-all flex flex-col justify-between"
                  >
                    <div className="space-y-3">
                      {/* Header */}
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs font-bold text-slate-900 bg-slate-100 px-2.5 py-1 rounded-lg">
                          {booking.bookingNumber}
                        </span>
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border ${badge.bg}`}>
                          {badge.label}
                        </span>
                      </div>

                      {/* Client info */}
                      <div className="flex items-center space-x-3 pt-1">
                        <Avatar
                          src={booking.client?.avatarUrl}
                          name={booking.client?.fullName}
                          size="md"
                        />
                        <div>
                          <h4 className="font-bold text-sm text-slate-900">{booking.client?.fullName}</h4>
                          <p className="text-xs text-slate-500">Client • Kigali</p>
                        </div>
                      </div>

                      {/* Appointment timing & Location */}
                      <div className="bg-slate-50 rounded-2xl p-3.5 text-xs space-y-2 border border-slate-100">
                        <div className="flex justify-between items-center text-slate-600">
                          <span className="flex items-center font-medium">
                            <Calendar className="w-3.5 h-3.5 text-slate-400 mr-1" />
                            <span>{dateStr}</span>
                          </span>
                          <span className="flex items-center font-bold text-slate-900">
                            <Clock className="w-3.5 h-3.5 text-slate-400 mr-1" />
                            <span>{booking.startTime} - {booking.endTime}</span>
                          </span>
                        </div>
                        <div className="flex items-start text-slate-600">
                          <MapPin className="w-3.5 h-3.5 text-slate-400 mr-1 shrink-0 mt-0.5" />
                          <span>{booking.jobAddress}, {booking.district}</span>
                        </div>
                        <div className="text-slate-700 italic border-t border-slate-200/60 pt-2 line-clamp-2">
                          "{booking.serviceDescription}"
                        </div>
                      </div>

                      {/* Client phone reveal */}
                      {isAccepted && booking.client?.phone && (
                        <div className="p-3 bg-emerald-50 rounded-2xl border border-emerald-200 text-xs flex items-center justify-between">
                          <div className="flex items-center space-x-2 text-emerald-900">
                            <Phone className="w-4 h-4 text-emerald-600" />
                            <span className="font-bold">Client: {booking.client.phone}</span>
                          </div>
                          <a
                            href={`tel:${booking.client.phone}`}
                            className="px-3 py-1 rounded-xl bg-rwanda-green text-white font-bold text-[10px]"
                          >
                            Call Client
                          </a>
                        </div>
                      )}
                    </div>

                    {/* Action buttons with strict transitions */}
                    <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
                      <div>
                        <div className="flex items-center space-x-2">
                          <span className="text-[10px] text-slate-400 uppercase font-semibold">Agreed Rate</span>
                          {booking.status === 'COMPLETED' && (
                            booking.payment?.status === 'PAID' ? (
                              <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-1.5 py-0.5 rounded">
                                ✓ Paid ({booking.payment.method})
                              </span>
                            ) : booking.payment?.method === 'CASH' && booking.payment?.status === 'PENDING' ? (
                              <span className="text-[10px] bg-amber-100 text-amber-800 font-bold px-1.5 py-0.5 rounded animate-pulse">
                                Cash Pending
                              </span>
                            ) : (
                              <span className="text-[10px] bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded">
                                Awaiting Client Settlement
                              </span>
                            )
                          )}
                        </div>
                        <span className="font-extrabold text-slate-900 font-['Outfit'] text-base">
                          {booking.agreedPrice?.toLocaleString()} RWF
                        </span>
                      </div>

                      {/* Transition Action Buttons */}
                      <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-end">
                        {/* Chat button for accepted, in-progress, or completed bookings (FR-CHAT-002 / BR-13) */}
                        {['ACCEPTED', 'IN_PROGRESS', 'COMPLETED'].includes(booking.status) && (
                          <button
                            type="button"
                            onClick={() => setChatBooking(booking)}
                            className="px-3 py-2 rounded-xl bg-emerald-50 text-emerald-800 hover:bg-emerald-100 font-bold text-xs flex items-center space-x-1 border border-emerald-200"
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                            <span>Chat</span>
                          </button>
                        )}

                        {booking.status === 'PENDING' && (
                          <>
                            <button
                              type="button"
                              disabled={isActionLoading}
                              onClick={() => handleBookingAction(booking.id, 'ACCEPTED')}
                              className="px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs flex items-center space-x-1.5 shadow-sm"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>Accept Request</span>
                            </button>
                            <button
                              type="button"
                              disabled={isActionLoading}
                              onClick={() => setDeclineModal({ isOpen: true, bookingId: booking.id, reason: '' })}
                              className="px-3.5 py-2 rounded-xl border border-slate-200 text-rose-600 hover:bg-rose-50 font-bold text-xs"
                            >
                              Decline
                            </button>
                          </>
                        )}

                        {booking.status === 'ACCEPTED' && (
                          <button
                            type="button"
                            disabled={isActionLoading}
                            onClick={() => handleBookingAction(booking.id, 'IN_PROGRESS')}
                            className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs flex items-center space-x-1.5 shadow-sm"
                          >
                            <Play className="w-3.5 h-3.5 fill-current" />
                            <span>Start Job</span>
                          </button>
                        )}

                        {booking.status === 'IN_PROGRESS' && (
                          <button
                            type="button"
                            disabled={isActionLoading}
                            onClick={() => handleBookingAction(booking.id, 'COMPLETED')}
                            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center space-x-1.5 shadow-sm"
                          >
                            <CheckCheck className="w-4 h-4" />
                            <span>Mark Completed</span>
                          </button>
                        )}

                        {booking.status === 'COMPLETED' && (
                          <>
                            {booking.payment?.method === 'CASH' && booking.payment?.status === 'PENDING' && (
                              <button
                                type="button"
                                disabled={confirmingCashId === booking.id}
                                onClick={() => handleConfirmCash(booking.id)}
                                className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs flex items-center space-x-1.5 shadow-sm"
                              >
                                <Banknote className="w-4 h-4" />
                                <span>{confirmingCashId === booking.id ? 'Confirming...' : 'Confirm Cash Received'}</span>
                              </button>
                            )}

                            <span className="px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-800 font-bold text-xs flex items-center space-x-1">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                              <span>Finalized</span>
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ==========================================
          TAB 3: WORKING HOURS & DAYS OFF (Availability Editor)
         ========================================== */}
      {activeTab === 'availability' && (
        <div className="space-y-8">
          {/* Status alerts */}
          {availSuccessMsg && (
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center space-x-2 animate-in fade-in">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{availSuccessMsg}</span>
            </div>
          )}
          {availErrorMsg && (
            <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-800 flex items-center space-x-2 animate-in fade-in">
              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
              <span>{availErrorMsg}</span>
            </div>
          )}

          {/* Section 1: Weekly Recurring Slots Editor */}
          <div className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-slate-900 font-['Outfit'] flex items-center space-x-2">
                  <Calendar className="w-5 h-5 text-rwanda-green" />
                  <span>Weekly Recurring Working Hours</span>
                </h3>
                <p className="text-xs text-slate-500">
                  Clients can only book time windows that fall inside these working hours.
                </p>
              </div>

              <button
                type="button"
                onClick={handleSaveWeeklySlots}
                disabled={savingSlots}
                className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-rwanda-green text-white text-xs font-bold hover:brightness-105 shadow-sm transition-all"
              >
                <Save className="w-4 h-4" />
                <span>{savingSlots ? 'Saving...' : 'Save Weekly Schedule'}</span>
              </button>
            </div>

            <div className="divide-y divide-slate-100 border border-slate-100 rounded-2xl overflow-hidden">
              {scheduleSlots.map((day, idx) => (
                <div
                  key={day.dayOfWeek}
                  className={`p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    day.isAvailable ? 'bg-white' : 'bg-slate-50/70 text-slate-400'
                  }`}
                >
                  <div className="flex items-center space-x-3">
                    <input
                      type="checkbox"
                      id={`day-${day.dayOfWeek}`}
                      checked={day.isAvailable}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        setScheduleSlots((prev) =>
                          prev.map((s, i) => (i === idx ? { ...s, isAvailable: checked } : s))
                        );
                      }}
                      className="w-4 h-4 text-rwanda-green rounded border-slate-300 focus:ring-emerald-500"
                    />
                    <label htmlFor={`day-${day.dayOfWeek}`} className="text-sm font-bold text-slate-800 cursor-pointer">
                      {day.dayName}
                    </label>
                  </div>

                  {day.isAvailable ? (
                    <div className="flex items-center space-x-3 text-xs">
                      <div className="flex items-center space-x-1.5">
                        <span className="text-slate-400 font-medium">From:</span>
                        <input
                          type="time"
                          value={day.startTime}
                          onChange={(e) => {
                            const val = e.target.value;
                            setScheduleSlots((prev) =>
                              prev.map((s, i) => (i === idx ? { ...s, startTime: val } : s))
                            );
                          }}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-800"
                        />
                      </div>
                      <span className="text-slate-300">to</span>
                      <div className="flex items-center space-x-1.5">
                        <span className="text-slate-400 font-medium">Until:</span>
                        <input
                          type="time"
                          value={day.endTime}
                          onChange={(e) => {
                            const val = e.target.value;
                            setScheduleSlots((prev) =>
                              prev.map((s, i) => (i === idx ? { ...s, endTime: val } : s))
                            );
                          }}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-800"
                        />
                      </div>
                    </div>
                  ) : (
                    <span className="text-xs text-slate-400 font-medium italic">
                      Marked as Day Off
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Section 2: Date Exclusions (Days Off) */}
          <div className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-xs space-y-6">
            <div>
              <h3 className="text-base font-bold text-slate-900 font-['Outfit'] flex items-center space-x-2">
                <CalendarOff className="w-5 h-5 text-amber-600" />
                <span>Upcoming Days Off & Date Exclusions</span>
              </h3>
              <p className="text-xs text-slate-500">
                Mark specific calendar dates as unavailable (e.g. public holidays, personal appointments).
              </p>
            </div>

            {/* Add Date Exclusion Form */}
            <form onSubmit={handleAddDayOff} className="grid grid-cols-1 sm:grid-cols-12 gap-3 p-4 bg-slate-50 rounded-2xl border border-slate-100">
              <div className="sm:col-span-4">
                <label className="text-[11px] font-bold text-slate-600 uppercase block mb-1">Date Off</label>
                <input
                  type="date"
                  min={new Date().toISOString().split('T')[0]}
                  value={newExclusionDate}
                  onChange={(e) => setNewExclusionDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-800"
                  required
                />
              </div>
              <div className="sm:col-span-6">
                <label className="text-[11px] font-bold text-slate-600 uppercase block mb-1">Reason (Optional)</label>
                <input
                  type="text"
                  value={newExclusionReason}
                  onChange={(e) => setNewExclusionReason(e.target.value)}
                  placeholder="e.g. Family wedding, Equipment overhaul, Rest day"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-800"
                />
              </div>
              <div className="sm:col-span-2 flex items-end">
                <button
                  type="submit"
                  disabled={savingExclusion || !newExclusionDate}
                  className="w-full py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 transition-colors disabled:opacity-50"
                >
                  {savingExclusion ? 'Adding...' : 'Add Day Off'}
                </button>
              </div>
            </form>

            {/* Current Days Off List */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Scheduled Days Off ({dateExclusions.length})
              </h4>
              {dateExclusions.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                  {dateExclusions.map((excl) => (
                    <div
                      key={excl.id}
                      className="p-3.5 bg-amber-50/60 rounded-2xl border border-amber-200/80 flex items-center justify-between text-xs"
                    >
                      <div>
                        <span className="font-bold text-slate-900 block">{excl.date}</span>
                        <span className="text-[11px] text-amber-800 italic block">{excl.reason || 'Day off'}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteDayOff(excl.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-white transition-colors"
                        title="Remove Day Off"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-400 italic">No upcoming days off scheduled.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Decline Reason Modal */}
      {declineModal.isOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in"
          onClick={() => setDeclineModal({ isOpen: false, bookingId: null, reason: '' })}
        >
          <div
            className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-bold text-base text-slate-900 font-['Outfit']">
              Decline This Booking Request?
            </h3>
            <p className="text-xs text-slate-500">
              Provide a brief note to the client explaining why you cannot accept this slot.
            </p>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleBookingAction(declineModal.bookingId, 'DECLINED', declineModal.reason);
              }}
              className="space-y-4"
            >
              <textarea
                rows={3}
                value={declineModal.reason}
                onChange={(e) => setDeclineModal((prev) => ({ ...prev, reason: e.target.value }))}
                placeholder="Reason (e.g. Schedule already fully committed, outside service area)..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-rose-500"
                required
              />

              <div className="flex items-center justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setDeclineModal({ isOpen: false, bookingId: null, reason: '' })}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoadingId === declineModal.bookingId}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold"
                >
                  Confirm Decline
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==========================================
          TAB 4: EDIT PROFILE & PRICING
         ========================================== */}
      {activeTab === 'profile' && (
        <div className="bg-white rounded-3xl border border-slate-200/80 p-8 shadow-xs space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <div>
              <h3 className="text-base font-bold text-slate-900 font-['Outfit']">
                Trade Profile & Service Rates
              </h3>
              <p className="text-xs text-slate-500">
                Update your trade category, bio, and base rate in Rwandan Francs (RWF).
              </p>
            </div>
            {profileSuccessMsg && (
              <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full animate-in fade-in">
                {profileSuccessMsg}
              </span>
            )}
            {profileErrorMsg && (
              <span className="text-xs font-bold text-red-700 bg-red-50 px-3 py-1 rounded-full animate-in fade-in">
                {profileErrorMsg}
              </span>
            )}
          </div>

          <form onSubmit={handleProfileSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Artisan Trade Category
                </label>
                <select
                  value={editForm.categoryId}
                  onChange={(e) => setEditForm({ ...editForm, categoryId: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Years of Vocational Experience
                </label>
                <input
                  type="number"
                  min="0"
                  max="60"
                  value={editForm.yearsOfExperience}
                  onChange={(e) => setEditForm({ ...editForm, yearsOfExperience: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Pricing Model
                </label>
                <select
                  value={editForm.priceType}
                  onChange={(e) => setEditForm({ ...editForm, priceType: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="HOURLY">Hourly Rate (RWF / hour)</option>
                  <option value="FIXED">Fixed Baseline Rate (RWF per project)</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Base Price in RWF
                </label>
                <input
                  type="number"
                  min="0"
                  step="500"
                  value={editForm.startingPrice}
                  onChange={(e) => setEditForm({ ...editForm, startingPrice: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  District
                </label>
                <select
                  value={editForm.district}
                  onChange={(e) => setEditForm({ ...editForm, district: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  {ALL_DISTRICTS.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Sector (Umurenge)
                </label>
                <input
                  type="text"
                  value={editForm.sector}
                  onChange={(e) => setEditForm({ ...editForm, sector: e.target.value })}
                  placeholder="e.g. Kimironko, Remera, Kacyiru"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Physical Workshop / Base Address
              </label>
              <input
                type="text"
                value={editForm.address}
                onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
                placeholder="e.g. KG 14 Ave, Near Kimironko Market"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Professional Bio & Specializations
              </label>
              <textarea
                rows={4}
                value={editForm.bio}
                onChange={(e) => setEditForm({ ...editForm, bio: e.target.value })}
                placeholder="Describe your trade expertise, specializations, warranties, and availability..."
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={profileSaving}
                className="inline-flex items-center space-x-2 px-6 py-2.5 rounded-xl bg-rwanda-green hover:brightness-105 active:scale-95 text-white font-bold text-xs shadow-md transition-all"
              >
                <Save className="w-4 h-4" />
                <span>{profileSaving ? 'Saving Changes...' : 'Save Profile'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ==========================================
          TAB 5: PORTFOLIO MANAGEMENT
         ========================================== */}
      {activeTab === 'portfolio' && (
        <div className="space-y-8">
          <div className="bg-white rounded-3xl border border-slate-200/80 p-8 shadow-xs space-y-6">
            <h3 className="text-base font-bold text-slate-900 font-['Outfit']">
              Upload Past Project Photo (Max 10 images)
            </h3>

            {portfolioMsg.text && (
              <div
                className={`p-3 rounded-xl text-xs font-semibold ${
                  portfolioMsg.type === 'success' ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-800'
                }`}
              >
                {portfolioMsg.text}
              </div>
            )}

            <form onSubmit={handlePortfolioUpload} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-600 block mb-1">Image File (JPG, PNG, WebP &lt; 5MB)</label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => setPortfolioFile(e.target.files[0])}
                    className="w-full text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-emerald-50 file:text-emerald-700 hover:file:bg-emerald-100"
                    required
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-600 block mb-1">Project Title</label>
                  <input
                    type="text"
                    value={portfolioTitle}
                    onChange={(e) => setPortfolioTitle(e.target.value)}
                    placeholder="e.g. Breaker Box Rewiring"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-800"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-600 block mb-1">Project Caption</label>
                <input
                  type="text"
                  value={portfolioCaption}
                  onChange={(e) => setPortfolioCaption(e.target.value)}
                  placeholder="e.g. Villa installation in Kacyiru"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-800"
                />
              </div>

              <button
                type="submit"
                disabled={portfolioUploading}
                className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-slate-900 text-white font-bold text-xs hover:bg-slate-800 transition-colors"
              >
                <Upload className="w-4 h-4" />
                <span>{portfolioUploading ? 'Uploading...' : 'Upload to Portfolio'}</span>
              </button>
            </form>
          </div>

          {/* Current Portfolio Grid */}
          <div className="bg-white rounded-3xl border border-slate-200/80 p-8 shadow-xs space-y-4">
            <h3 className="text-base font-bold text-slate-900 font-['Outfit']">
              Your Current Portfolio Work ({profile?.portfolioImages?.length || 0})
            </h3>

            {profile?.portfolioImages?.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                {profile.portfolioImages.map((img) => (
                  <div key={img.id} className="relative group rounded-2xl overflow-hidden border border-slate-200 aspect-square">
                    <img
                      src={img.imageUrl}
                      alt={img.title || 'Work'}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity p-3 flex flex-col justify-between text-white">
                      <div>
                        <p className="font-bold text-xs truncate">{img.title || 'Project'}</p>
                        {img.caption && <p className="text-[10px] text-slate-300 line-clamp-2">{img.caption}</p>}
                      </div>
                      <button
                        type="button"
                        onClick={() => handlePortfolioDelete(img.id)}
                        className="self-end p-2 bg-red-600 rounded-xl hover:bg-red-700 text-white shadow-md transition-colors"
                        title="Delete photo"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400 italic">No portfolio images uploaded yet.</p>
            )}
          </div>
        </div>
      )}

      {/* ==========================================
          TAB 6: CERTIFICATE MANAGEMENT
         ========================================== */}
      {activeTab === 'certificates' && (
        <div className="space-y-8">
          <div className="bg-white rounded-3xl border border-slate-200/80 p-8 shadow-xs space-y-6">
            <h3 className="text-base font-bold text-slate-900 font-['Outfit']">
              Submit Vocational Certificate for Admin Verification
            </h3>

            {certMsg.text && (
              <div
                className={`p-3 rounded-xl text-xs font-semibold ${
                  certMsg.type === 'success' ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-800'
                }`}
              >
                {certMsg.text}
              </div>
            )}

            <form onSubmit={handleCertUpload} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-600 block mb-1">
                    Certificate Document (PDF, JPG, PNG &lt; 5MB)
                  </label>
                  <input
                    type="file"
                    accept=".pdf,image/*"
                    onChange={(e) => setCertFile(e.target.files[0])}
                    className="w-full text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-emerald-50 file:text-emerald-700 hover:file:bg-emerald-100"
                    required
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-600 block mb-1">Certificate Title</label>
                  <input
                    type="text"
                    value={certTitle}
                    onChange={(e) => setCertTitle(e.target.value)}
                    placeholder="e.g. RTB TVET Level 4 Electrical"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-800"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-600 block mb-1">Issuing Organization</label>
                  <input
                    type="text"
                    value={certIssuingOrg}
                    onChange={(e) => setCertIssuingOrg(e.target.value)}
                    placeholder="e.g. Rwanda TVET Board (RTB)"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-800"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-600 block mb-1">Year of Issue</label>
                  <input
                    type="number"
                    min="1990"
                    max={new Date().getFullYear()}
                    value={certIssueYear}
                    onChange={(e) => setCertIssueYear(e.target.value)}
                    placeholder="e.g. 2021"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-800"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={certUploading}
                className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-slate-900 text-white font-bold text-xs hover:bg-slate-800 transition-colors"
              >
                <FileText className="w-4 h-4" />
                <span>{certUploading ? 'Submitting Document...' : 'Submit for Verification'}</span>
              </button>
            </form>
          </div>

          {/* Uploaded Certificates List */}
          <div className="bg-white rounded-3xl border border-slate-200/80 p-8 shadow-xs space-y-4">
            <h3 className="text-base font-bold text-slate-900 font-['Outfit']">
              Submitted Credentials ({profile?.certificates?.length || 0})
            </h3>

            {profile?.certificates?.length > 0 ? (
              <div className="space-y-3">
                {profile.certificates.map((cert) => (
                  <div
                    key={cert.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between p-4 rounded-2xl bg-slate-50 border border-slate-100 gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center space-x-2">
                        <FileText className="w-4 h-4 text-slate-400" />
                        <h4 className="font-bold text-sm text-slate-800">{cert.title}</h4>
                      </div>
                      <p className="text-xs text-slate-500">
                        {cert.issuingOrg || 'Vocational Institution'} {cert.issueYear ? `• Year ${cert.issueYear}` : ''}
                      </p>
                    </div>

                    <div className="flex items-center space-x-3">
                      <span
                        className={`px-3 py-1 rounded-full text-[11px] font-extrabold ${
                          cert.verificationStatus === 'APPROVED'
                            ? 'bg-emerald-100 text-emerald-800'
                            : cert.verificationStatus === 'REJECTED'
                            ? 'bg-red-100 text-red-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {cert.verificationStatus}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400 italic">No certificates submitted yet.</p>
            )}
          </div>
        </div>
      )}

      {/* Booking Chat Modal */}
      {chatBooking && (
        <BookingChatModal
          booking={chatBooking}
          currentUserId={user?.id}
          currentUserRole="ARTISAN"
          onClose={() => setChatBooking(null)}
        />
      )}

    </div>
  );
}
