import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getBookings, updateBookingStatus } from '../api/booking.api';
import Avatar from '../components/common/Avatar';
import {
  Calendar,
  Search,
  Star,
  ShieldCheck,
  MapPin,
  Phone,
  Clock,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  FileText,
  Coins,
  ChevronRight,
  MessageSquare,
  CreditCard,
  X,
} from 'lucide-react';
import BookingChatModal from '../components/BookingChatModal';
import PaymentModal from '../components/PaymentModal';
import ReviewModal from '../components/ReviewModal';

const STATUS_TABS = [
  { label: 'All Bookings', value: '' },
  { label: 'Pending', value: 'PENDING' },
  { label: 'Accepted', value: 'ACCEPTED' },
  { label: 'In Progress', value: 'IN_PROGRESS' },
  { label: 'Completed', value: 'COMPLETED' },
  { label: 'Cancelled', value: 'CANCELLED' },
];

const STATUS_BADGES = {
  PENDING: { bg: 'bg-amber-100 text-amber-800 border-amber-200', label: 'Pending Approval' },
  ACCEPTED: { bg: 'bg-blue-100 text-blue-800 border-blue-200', label: 'Accepted & Scheduled' },
  IN_PROGRESS: { bg: 'bg-purple-100 text-purple-800 border-purple-200', label: 'Work In Progress' },
  COMPLETED: { bg: 'bg-emerald-100 text-emerald-800 border-emerald-200', label: 'Completed' },
  CANCELLED: { bg: 'bg-rose-100 text-rose-800 border-rose-200', label: 'Cancelled' },
  DECLINED: { bg: 'bg-slate-100 text-slate-700 border-slate-200', label: 'Declined' },
};

export default function ClientDashboardPage() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();

  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeStatus, setActiveStatus] = useState('');
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [chatBooking, setChatBooking] = useState(null);
  const [paymentBooking, setPaymentBooking] = useState(null);
  const [reviewBooking, setReviewBooking] = useState(null);

  // Cancellation modal state
  const [cancellingBookingId, setCancellingBookingId] = useState(null);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelling, setCancelling] = useState(false);

  // Success notification banner if redirected after booking
  const [bannerNotice, setBannerNotice] = useState(
    searchParams.get('booked') ? 'Your booking request was submitted successfully!' : ''
  );

  const fetchBookings = async () => {
    setLoading(true);
    try {
      const params = {};
      if (activeStatus) params.status = activeStatus;
      const res = await getBookings(params);
      if (res.success && res.data) {
        setBookings(res.data.bookings || []);
      }
    } catch (err) {
      console.error('Failed to load bookings:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBookings();
  }, [activeStatus]);

  const handleCancelSubmit = async (e) => {
    e.preventDefault();
    if (!cancellingBookingId) return;

    setCancelling(true);
    try {
      const res = await updateBookingStatus(cancellingBookingId, {
        status: 'CANCELLED',
        reason: cancelReason.trim() || 'Cancelled by client',
      });
      if (res.success) {
        setBookings((prev) =>
          prev.map((b) => (b.id === cancellingBookingId ? { ...b, status: 'CANCELLED' } : b))
        );
        setCancellingBookingId(null);
        setCancelReason('');
        if (selectedBooking?.id === cancellingBookingId) {
          setSelectedBooking((b) => ({ ...b, status: 'CANCELLED' }));
        }
      }
    } catch (err) {
      alert(err.message || 'Failed to cancel booking.');
    } finally {
      setCancelling(false);
    }
  };

  // Metrics calculation
  const totalCount = bookings.length;
  const pendingCount = bookings.filter((b) => b.status === 'PENDING').length;
  const activeCount = bookings.filter((b) => ['ACCEPTED', 'IN_PROGRESS'].includes(b.status)).length;
  const completedCount = bookings.filter((b) => b.status === 'COMPLETED').length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      
      {/* Welcome Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-slate-900 via-slate-800 to-rwanda-green-dark text-white p-8 sm:p-10 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex flex-col sm:flex-row sm:items-center space-y-4 sm:space-y-0 sm:space-x-5">
          <Avatar
            src={user?.avatarUrl}
            name={user?.fullName}
            size="xl"
            className="w-20 h-20 !rounded-3xl ring-4 ring-blue-500/30 shadow-lg"
          />
          <div className="space-y-1.5">
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-blue-500/20 text-blue-300 text-xs font-semibold">
              <Calendar className="w-3.5 h-3.5" />
              <span>Client Management Portal • Umukiriya</span>
            </div>
            <h1 className="text-3xl font-extrabold font-['Outfit']">
              Muraho, {user?.fullName || 'Client'}!
            </h1>
            <p className="text-slate-300 text-sm max-w-xl">
              Track appointments, review artisan contact details once accepted, and manage your service requests.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link
            to="/search"
            className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-rwanda-yellow text-slate-900 text-xs font-bold hover:brightness-105 active:scale-95 shadow-md transition-all"
          >
            <Search className="w-4 h-4" />
            <span>Find Artisans</span>
          </Link>
        </div>
      </div>

      {/* Success banner if redirected */}
      {bannerNotice && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center justify-between animate-in fade-in">
          <div className="flex items-center space-x-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span className="font-semibold">{bannerNotice}</span>
          </div>
          <button onClick={() => setBannerNotice('')} className="text-slate-400 hover:text-slate-600">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Quick Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 bg-white rounded-2xl border border-slate-200/80 shadow-xs space-y-1">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Total Bookings</span>
          <p className="text-2xl font-black text-slate-900 font-['Outfit']">{totalCount}</p>
          <span className="text-[10px] text-slate-400">All lifetime appointments</span>
        </div>
        <div className="p-5 bg-white rounded-2xl border border-slate-200/80 shadow-xs space-y-1">
          <span className="text-[11px] font-bold text-amber-500 uppercase tracking-wider">Pending Approval</span>
          <p className="text-2xl font-black text-slate-900 font-['Outfit']">{pendingCount}</p>
          <span className="text-[10px] text-slate-400">Awaiting artisan response</span>
        </div>
        <div className="p-5 bg-white rounded-2xl border border-slate-200/80 shadow-xs space-y-1">
          <span className="text-[11px] font-bold text-blue-500 uppercase tracking-wider">Active & Scheduled</span>
          <p className="text-2xl font-black text-slate-900 font-['Outfit']">{activeCount}</p>
          <span className="text-[10px] text-slate-400">Accepted or in progress</span>
        </div>
        <div className="p-5 bg-white rounded-2xl border border-slate-200/80 shadow-xs space-y-1">
          <span className="text-[11px] font-bold text-emerald-600 uppercase tracking-wider">Completed Jobs</span>
          <p className="text-2xl font-black text-slate-900 font-['Outfit']">{completedCount}</p>
          <span className="text-[10px] text-slate-400">Successfully finalized</span>
        </div>
      </div>

      {/* Bookings Section */}
      <div className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-xs space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-lg font-bold text-slate-900 font-['Outfit']">My Service Appointments</h2>
            <p className="text-xs text-slate-500">View appointment progression and unlocked artisan contact numbers</p>
          </div>

          {/* Status Filter Tabs */}
          <div className="flex items-center space-x-1.5 overflow-x-auto pb-2 sm:pb-0">
            {STATUS_TABS.map((tab) => {
              const isActive = activeStatus === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => setActiveStatus(tab.value)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                    isActive
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Loading Spinner */}
        {loading && (
          <div className="py-16 text-center space-y-3">
            <div className="w-8 h-8 border-3 border-rwanda-green/30 border-t-rwanda-green rounded-full animate-spin mx-auto"></div>
            <p className="text-xs text-slate-400">Loading your service bookings...</p>
          </div>
        )}

        {/* Empty State */}
        {!loading && bookings.length === 0 && (
          <div className="py-16 text-center space-y-4">
            <div className="w-16 h-16 rounded-3xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
              <Calendar className="w-8 h-8" />
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-bold text-slate-800 font-['Outfit']">No Bookings Found</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                {activeStatus
                  ? `You don't have any bookings matching status "${activeStatus}".`
                  : 'You have not booked any artisans yet. Browse certified technicians across Kigali.'}
              </p>
            </div>
            <Link
              to="/search"
              className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-rwanda-green text-white text-xs font-bold hover:brightness-105"
            >
              <Search className="w-3.5 h-3.5" />
              <span>Browse Artisans</span>
            </Link>
          </div>
        )}

        {/* Bookings Cards Grid */}
        {!loading && bookings.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {bookings.map((booking) => {
              const badge = STATUS_BADGES[booking.status] || STATUS_BADGES.PENDING;
              const isAccepted = ['ACCEPTED', 'IN_PROGRESS', 'COMPLETED'].includes(booking.status);
              const canCancel = ['PENDING', 'ACCEPTED'].includes(booking.status);
              const dateStr = new Date(booking.scheduledDate).toISOString().split('T')[0];

              return (
                <div
                  key={booking.id}
                  className="rounded-2xl border border-slate-200/90 p-5 hover:border-emerald-500/40 hover:shadow-md transition-all space-y-4 bg-white flex flex-col justify-between"
                >
                  <div className="space-y-3">
                    {/* Header: Ref + Status */}
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-bold text-slate-900 bg-slate-100 px-2.5 py-1 rounded-lg">
                        {booking.bookingNumber}
                      </span>
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border ${badge.bg}`}>
                        {badge.label}
                      </span>
                    </div>

                    {/* Artisan Info */}
                    <div className="flex items-center space-x-3 pt-1">
                      <Avatar
                        src={booking.artisanProfile?.user?.avatarUrl}
                        name={booking.artisanProfile?.user?.fullName}
                        size="md"
                      />
                      <div>
                        <h4 className="font-bold text-sm text-slate-900">
                          {booking.artisanProfile?.user?.fullName}
                        </h4>
                        <p className="text-xs text-slate-500">
                          {booking.artisanProfile?.category?.name} • {booking.district}
                        </p>
                      </div>
                    </div>

                    {/* Appointment Details */}
                    <div className="bg-slate-50 rounded-xl p-3 text-xs space-y-1.5 border border-slate-100">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500 flex items-center">
                          <Calendar className="w-3.5 h-3.5 text-slate-400 mr-1" />
                          <span>{dateStr}</span>
                        </span>
                        <span className="font-bold text-slate-800 flex items-center">
                          <Clock className="w-3.5 h-3.5 text-slate-400 mr-1" />
                          <span>{booking.startTime} - {booking.endTime}</span>
                        </span>
                      </div>
                      <div className="text-slate-600 line-clamp-1 italic">
                        "{booking.serviceDescription}"
                      </div>
                    </div>

                    {/* Phone Privacy Reveal */}
                    <div className="pt-1">
                      {isAccepted ? (
                        <div className="p-2.5 bg-emerald-50 rounded-xl border border-emerald-200 text-xs flex items-center justify-between">
                          <div className="flex items-center space-x-2 text-emerald-900">
                            <Phone className="w-3.5 h-3.5 text-emerald-600" />
                            <span className="font-bold">{booking.artisanProfile?.user?.phone}</span>
                          </div>
                          <a
                            href={`tel:${booking.artisanProfile?.user?.phone}`}
                            className="px-2.5 py-1 rounded-lg bg-rwanda-green text-white font-bold text-[10px]"
                          >
                            Call Pro
                          </a>
                        </div>
                      ) : (
                        <div className="text-[11px] text-slate-400 flex items-center space-x-1.5 italic">
                          <ShieldCheck className="w-3.5 h-3.5 text-slate-400" />
                          <span>Artisan phone unlocked once accepted</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Footer: Price + Actions */}
                  <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="text-[10px] text-slate-400 uppercase font-semibold">Agreed Rate:</span>
                        {booking.status === 'COMPLETED' && (
                          booking.payment?.status === 'PAID' ? (
                            <span className="inline-flex items-center text-[10px] bg-emerald-100 text-emerald-800 font-bold px-1.5 py-0.2 rounded">
                              ✓ Paid (Simulated)
                            </span>
                          ) : booking.payment?.status === 'PENDING' ? (
                            <span className="inline-flex items-center text-[10px] bg-blue-100 text-blue-800 font-bold px-1.5 py-0.2 rounded">
                              Cash Pending
                            </span>
                          ) : (
                            <span className="inline-flex items-center text-[10px] bg-amber-100 text-amber-800 font-bold px-1.5 py-0.2 rounded">
                              Payment Due
                            </span>
                          )
                        )}
                      </div>
                      <span className="font-extrabold text-slate-900 font-['Outfit'] text-sm">
                        {booking.agreedPrice?.toLocaleString()} RWF
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {/* Chat button for accepted, in-progress, or completed bookings (FR-CHAT-002 / BR-13) */}
                      {['ACCEPTED', 'IN_PROGRESS', 'COMPLETED'].includes(booking.status) && (
                        <button
                          type="button"
                          onClick={() => setChatBooking(booking)}
                          className="px-2.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-800 hover:bg-emerald-100 font-semibold text-xs flex items-center space-x-1 border border-emerald-200"
                        >
                          <MessageSquare className="w-3.5 h-3.5 text-emerald-700" />
                          <span>Chat</span>
                        </button>
                      )}

                      {/* Payment Action for COMPLETED */}
                      {booking.status === 'COMPLETED' && (
                        booking.payment?.status === 'PAID' ? (
                          <button
                            type="button"
                            onClick={() => setPaymentBooking(booking)}
                            className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 font-semibold text-xs flex items-center space-x-1"
                          >
                            <FileText className="w-3.5 h-3.5 text-slate-500" />
                            <span>Receipt</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setPaymentBooking(booking)}
                            className="px-2.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs flex items-center space-x-1 shadow-xs"
                          >
                            <Coins className="w-3.5 h-3.5" />
                            <span>Pay Now</span>
                          </button>
                        )
                      )}

                      {/* Review Action for COMPLETED */}
                      {booking.status === 'COMPLETED' && !booking.review && (
                        <button
                          type="button"
                          onClick={() => setReviewBooking(booking)}
                          className="px-2.5 py-1.5 rounded-lg bg-amber-50 text-amber-800 hover:bg-amber-100 border border-amber-200 font-bold text-xs flex items-center space-x-1"
                        >
                          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                          <span>Review</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => setSelectedBooking(booking)}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 font-semibold text-xs"
                      >
                        Details
                      </button>

                      {canCancel && (
                        <button
                          type="button"
                          onClick={() => {
                            setCancellingBookingId(booking.id);
                            setCancelReason('');
                          }}
                          className="px-2.5 py-1.5 rounded-lg text-rose-600 hover:bg-rose-50 font-semibold text-xs"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Booking Detail Modal */}
      {selectedBooking && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in"
          onClick={() => setSelectedBooking(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 space-y-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="space-y-0.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Appointment Specs
                </span>
                <h3 className="font-bold text-base text-slate-900 font-['Outfit']">
                  {selectedBooking.bookingNumber}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedBooking(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex justify-between py-1 border-b border-slate-50">
                <span className="text-slate-500">Status</span>
                <span className="font-bold">{selectedBooking.status}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-50">
                <span className="text-slate-500">Scheduled Date</span>
                <span className="font-bold">
                  {new Date(selectedBooking.scheduledDate).toISOString().split('T')[0]}
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-50">
                <span className="text-slate-500">Time Slot</span>
                <span className="font-bold">
                  {selectedBooking.startTime} - {selectedBooking.endTime} (CAT)
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-50">
                <span className="text-slate-500">Location Address</span>
                <span className="font-bold text-right max-w-xs">{selectedBooking.jobAddress}, {selectedBooking.district}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-50">
                <span className="text-slate-500">Agreed Price</span>
                <span className="font-extrabold text-sm text-slate-900 font-['Outfit']">
                  {selectedBooking.agreedPrice?.toLocaleString()} RWF
                </span>
              </div>

              {selectedBooking.artisanProfile?.user?.phone && (
                <div className="flex justify-between py-1 border-b border-slate-50">
                  <span className="text-slate-500">Artisan Direct Phone</span>
                  <span className="font-bold text-emerald-700">
                    {selectedBooking.artisanProfile.user.phone}
                  </span>
                </div>
              )}

              <div className="pt-2">
                <span className="text-slate-500 block mb-1">Job Description:</span>
                <p className="p-3 bg-slate-50 rounded-xl text-slate-700 leading-relaxed border border-slate-100">
                  {selectedBooking.serviceDescription}
                </p>
              </div>

              {selectedBooking.cancellationReason && (
                <div className="p-3 bg-rose-50 rounded-xl text-rose-800 border border-rose-100">
                  <strong>Cancellation Reason:</strong> {selectedBooking.cancellationReason}
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center space-x-2">
                {['ACCEPTED', 'IN_PROGRESS', 'COMPLETED'].includes(selectedBooking.status) && (
                  <button
                    type="button"
                    onClick={() => {
                      setChatBooking(selectedBooking);
                      setSelectedBooking(null);
                    }}
                    className="px-3 py-2 rounded-xl bg-emerald-50 text-emerald-800 hover:bg-emerald-100 font-semibold text-xs flex items-center space-x-1 border border-emerald-200"
                  >
                    <MessageSquare className="w-3.5 h-3.5 text-emerald-700" />
                    <span>Open Chat</span>
                  </button>
                )}

                {selectedBooking.status === 'COMPLETED' && (
                  selectedBooking.payment?.status === 'PAID' ? (
                    <button
                      type="button"
                      onClick={() => {
                        setPaymentBooking(selectedBooking);
                        setSelectedBooking(null);
                      }}
                      className="px-3 py-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 font-semibold text-xs flex items-center space-x-1"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>Receipt</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setPaymentBooking(selectedBooking);
                        setSelectedBooking(null);
                      }}
                      className="px-3 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs flex items-center space-x-1"
                    >
                      <Coins className="w-3.5 h-3.5" />
                      <span>Pay Now</span>
                    </button>
                  )
                )}

                {selectedBooking.status === 'COMPLETED' && !selectedBooking.review && (
                  <button
                    type="button"
                    onClick={() => {
                      setReviewBooking(selectedBooking);
                      setSelectedBooking(null);
                    }}
                    className="px-3 py-2 rounded-xl bg-amber-50 text-amber-800 hover:bg-amber-100 border border-amber-200 font-bold text-xs flex items-center space-x-1"
                  >
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                    <span>Rate Experience</span>
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => setSelectedBooking(null)}
                className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Cancellation Reason Modal */}
      {cancellingBookingId && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in"
          onClick={() => setCancellingBookingId(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-bold text-base text-slate-900 font-['Outfit']">
              Cancel This Service Booking?
            </h3>
            <p className="text-xs text-slate-500">
              Please let the artisan know why you are cancelling this appointment slot.
            </p>

            <form onSubmit={handleCancelSubmit} className="space-y-4">
              <textarea
                rows={3}
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="Reason for cancellation (e.g. Schedule conflict, problem already resolved)..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-rose-500"
                required
              />

              <div className="flex items-center justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setCancellingBookingId(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 text-xs font-semibold"
                >
                  Keep Booking
                </button>
                <button
                  type="submit"
                  disabled={cancelling}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold disabled:opacity-50"
                >
                  {cancelling ? 'Cancelling...' : 'Confirm Cancellation'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Booking Chat Modal */}
      {chatBooking && (
        <BookingChatModal
          booking={chatBooking}
          currentUserId={user?.id}
          currentUserRole="CLIENT"
          onClose={() => setChatBooking(null)}
        />
      )}

      {/* Payment / Receipt Modal */}
      {paymentBooking && (
        <PaymentModal
          booking={paymentBooking}
          onClose={() => {
            setPaymentBooking(null);
            fetchBookings();
          }}
          onPaymentSuccess={() => {
            fetchBookings();
          }}
        />
      )}

      {/* Review Modal */}
      {reviewBooking && (
        <ReviewModal
          booking={reviewBooking}
          onClose={() => {
            setReviewBooking(null);
            fetchBookings();
          }}
          onReviewSubmitted={() => {
            fetchBookings();
          }}
        />
      )}
    </div>
  );
}
