import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { getArtisanById } from '../api/artisan.api';
import { getArtisanAvailability, createBooking } from '../api/booking.api';
import { useAuth } from '../context/AuthContext';
import Avatar from '../components/common/Avatar';
import {
  Calendar,
  Clock,
  MapPin,
  ShieldCheck,
  Star,
  Coins,
  ArrowLeft,
  CheckCircle2,
  AlertTriangle,
  Info,
  ChevronRight,
} from 'lucide-react';

const RWANDA_DISTRICTS = [
  'Gasabo', 'Kicukiro', 'Nyarugenge',
  'Musanze', 'Huye', 'Rubavu', 'Rwamagana',
  'Bugesera', 'Muhanga', 'Nyagatare', 'Gicumbi', 'Karongi',
];

export default function BookingPage() {
  const { artisanId } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated, role } = useAuth();

  const [artisan, setArtisan] = useState(null);
  const [loadingArtisan, setLoadingArtisan] = useState(true);

  // Form states
  const todayStr = new Date().toISOString().split('T')[0];
  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [selectedStartTime, setSelectedStartTime] = useState('');
  const [selectedDurationHours, setSelectedDurationHours] = useState(2);
  const [jobDescription, setJobDescription] = useState('');
  const [address, setAddress] = useState('');
  const [district, setDistrict] = useState('Gasabo');
  const [sector, setSector] = useState('');

  // Availability states
  const [availLoading, setAvailLoading] = useState(false);
  const [availabilityData, setAvailabilityData] = useState(null);

  // Submission state
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successBooking, setSuccessBooking] = useState(null);

  // Load artisan profile
  useEffect(() => {
    const fetchArtisan = async () => {
      setLoadingArtisan(true);
      try {
        const res = await getArtisanById(artisanId);
        if (res.success && res.data) {
          setArtisan(res.data);
          setDistrict(res.data.district || 'Gasabo');
          setSector(res.data.sector || '');
        }
      } catch (err) {
        setErrorMessage(err.message || 'Failed to load artisan details.');
      } finally {
        setLoadingArtisan(false);
      }
    };
    fetchArtisan();
  }, [artisanId]);

  // Load availability when date changes
  useEffect(() => {
    if (!artisanId || !selectedDate) return;

    const fetchAvailability = async () => {
      setAvailLoading(true);
      setSelectedStartTime('');
      setErrorMessage('');
      try {
        const res = await getArtisanAvailability(artisanId, selectedDate);
        if (res.success && res.data) {
          setAvailabilityData(res.data);
          // Auto-select first available slot if present
          if (res.data.availableSlots?.length > 0) {
            setSelectedStartTime(res.data.availableSlots[0]);
          }
        }
      } catch (err) {
        setAvailabilityData(null);
      } finally {
        setAvailLoading(false);
      }
    };

    fetchAvailability();
  }, [artisanId, selectedDate]);

  // Calculate End Time
  const calculateEndTime = (start, duration) => {
    if (!start) return '';
    const [h, m] = start.split(':').map(Number);
    const endMinutes = h * 60 + m + duration * 60;
    const endH = Math.floor(endMinutes / 60);
    const endM = endMinutes % 60;
    return `${String(endH).padStart(2, '0')}:${String(endM).padStart(2, '0')}`;
  };

  const selectedEndTime = calculateEndTime(selectedStartTime, selectedDurationHours);

  // Calculate Price in RWF
  const calculateTotalPrice = () => {
    if (!artisan) return 0;
    if (artisan.priceType === 'FIXED') {
      return artisan.startingPrice;
    }
    return Math.round(selectedDurationHours * artisan.startingPrice);
  };

  const totalPrice = calculateTotalPrice();

  // Handle Booking Submit
  const handleBookingSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    if (!isAuthenticated) {
      navigate(`/login?redirect=/book/${artisanId}`);
      return;
    }

    if (role !== 'CLIENT') {
      setErrorMessage('Only Client accounts can create service bookings. Please sign in as a client.');
      return;
    }

    if (!selectedStartTime) {
      setErrorMessage('Please pick an available time slot.');
      return;
    }

    if (!jobDescription.trim() || jobDescription.trim().length < 5) {
      setErrorMessage('Please provide a job description (at least 5 characters).');
      return;
    }

    if (!address.trim()) {
      setErrorMessage('Please provide the physical address where the work will take place.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        artisanProfileId: artisanId,
        scheduledDate: selectedDate,
        startTime: selectedStartTime,
        endTime: selectedEndTime,
        jobDescription: jobDescription.trim(),
        address: address.trim(),
        district,
        sector: sector.trim(),
      };

      const res = await createBooking(payload);
      if (res.success && res.data) {
        setSuccessBooking(res.data);
      }
    } catch (err) {
      if (err.statusCode === 409 || err.message?.includes('overlaps') || err.message?.includes('conflict')) {
        setErrorMessage('This slot was just taken, please pick another.');
        // Refresh availability
        const refresh = await getArtisanAvailability(artisanId, selectedDate).catch(() => {});
        if (refresh?.data) setAvailabilityData(refresh.data);
      } else {
        setErrorMessage(err.message || 'Failed to submit booking request.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingArtisan) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center space-y-4">
        <div className="w-12 h-12 border-4 border-rwanda-green/30 border-t-rwanda-green rounded-full animate-spin mx-auto"></div>
        <p className="text-sm text-slate-500 font-medium">Loading artisan booking calendar...</p>
      </div>
    );
  }

  if (!artisan) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center space-y-4">
        <AlertTriangle className="w-12 h-12 text-amber-500 mx-auto" />
        <h2 className="text-xl font-bold text-slate-800">Artisan Not Found</h2>
        <p className="text-sm text-slate-500">The artisan profile you are trying to book could not be found.</p>
        <Link to="/search" className="inline-block px-5 py-2.5 rounded-xl bg-rwanda-green text-white text-xs font-bold">
          Back to Directory
        </Link>
      </div>
    );
  }

  // Booking Success Confirmation View
  if (successBooking) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16">
        <div className="bg-white rounded-3xl border border-slate-200/80 p-8 sm:p-12 text-center space-y-6 shadow-xl">
          <div className="w-16 h-16 bg-emerald-100 text-rwanda-green rounded-3xl flex items-center justify-center mx-auto shadow-sm">
            <CheckCircle2 className="w-8 h-8" />
          </div>

          <div className="space-y-2">
            <span className="text-xs font-bold uppercase tracking-wider text-rwanda-green">
              Booking Request Submitted
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 font-['Outfit']">
              Murakoze! Your Booking is Queued
            </h1>
            <p className="text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
              We have notified <strong>{artisan.user?.fullName}</strong>. Once they accept your request, their direct contact phone number will be unlocked.
            </p>
          </div>

          {/* Booking Summary Box */}
          <div className="bg-slate-50 rounded-2xl p-6 text-left border border-slate-100 space-y-3 text-xs">
            <div className="flex justify-between items-center pb-3 border-b border-slate-200/60">
              <span className="text-slate-500">Booking Reference</span>
              <span className="font-mono font-bold text-slate-900">{successBooking.bookingNumber}</span>
            </div>
            <div className="flex justify-between items-center pb-3 border-b border-slate-200/60">
              <span className="text-slate-500">Appointment Date</span>
              <span className="font-bold text-slate-800">{selectedDate}</span>
            </div>
            <div className="flex justify-between items-center pb-3 border-b border-slate-200/60">
              <span className="text-slate-500">Time Window</span>
              <span className="font-bold text-slate-800">
                {successBooking.startTime} - {successBooking.endTime} (CAT)
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-500">Agreed Price</span>
              <span className="font-extrabold text-slate-900 text-sm font-['Outfit']">
                {successBooking.agreedPrice?.toLocaleString()} RWF
              </span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-4">
            <Link
              to="/dashboard/client"
              className="w-full sm:w-auto px-6 py-3 rounded-xl bg-rwanda-green text-white text-xs font-bold hover:brightness-105 shadow-md transition-all"
            >
              Go to My Bookings
            </Link>
            <Link
              to="/search"
              className="w-full sm:w-auto px-6 py-3 rounded-xl border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50 transition-colors"
            >
              Browse More Artisans
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Back Link */}
      <Link
        to={`/artisans/${artisan.id}`}
        className="inline-flex items-center space-x-1.5 text-xs font-semibold text-slate-500 hover:text-rwanda-green transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to {artisan.user?.fullName}'s Profile</span>
      </Link>

      {/* Main Grid: Artisan Preview & Booking Form */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
        
        {/* Left Column: Artisan Mini Card & Price Breakdown */}
        <div className="md:col-span-5 space-y-6">
          <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-sm space-y-5">
            <div className="flex items-center space-x-4">
              <Avatar
                src={artisan.user?.avatarUrl}
                name={artisan.user?.fullName}
                size="lg"
                className="w-16 h-16 !rounded-2xl"
              />
              <div>
                <h2 className="font-bold text-slate-900 text-base font-['Outfit']">
                  {artisan.user?.fullName}
                </h2>
                <p className="text-xs text-slate-500">{artisan.category?.name}</p>
                <div className="flex items-center text-xs text-amber-500 font-bold mt-1">
                  <Star className="w-3.5 h-3.5 fill-current mr-1" />
                  <span>{artisan.averageRating ? artisan.averageRating.toFixed(1) : '5.0'}</span>
                  <span className="text-slate-400 font-normal ml-1">({artisan.totalReviews || 0} reviews)</span>
                </div>
              </div>
            </div>

            <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-100 flex items-center justify-between text-xs">
              <span className="text-slate-500 font-medium">Standard Rate</span>
              <span className="font-bold text-slate-900 font-['Outfit']">
                {artisan.startingPrice?.toLocaleString()} RWF {artisan.priceType === 'HOURLY' ? '/ hr' : 'fixed'}
              </span>
            </div>

            <div className="space-y-2 text-xs text-slate-600">
              <div className="flex items-center space-x-2">
                <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>Base location: {artisan.district}, {artisan.sector}</span>
              </div>
              <div className="flex items-center space-x-2">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>Verified National ID & RTB Credentials</span>
              </div>
            </div>
          </div>

          {/* Pricing Box */}
          <div className="bg-gradient-to-br from-slate-900 to-emerald-950 text-white rounded-3xl p-6 shadow-xl space-y-4">
            <h3 className="text-sm font-extrabold font-['Outfit'] text-rwanda-yellow flex items-center space-x-2">
              <Coins className="w-4 h-4" />
              <span>Transparent Price Summary</span>
            </h3>

            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between text-slate-300">
                <span>Pricing Model</span>
                <span className="font-semibold text-white capitalize">{artisan.priceType?.toLowerCase()}</span>
              </div>
              {artisan.priceType === 'HOURLY' && (
                <>
                  <div className="flex justify-between text-slate-300">
                    <span>Base Hourly Rate</span>
                    <span className="font-semibold text-white">{artisan.startingPrice?.toLocaleString()} RWF / hr</span>
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span>Estimated Duration</span>
                    <span className="font-semibold text-white">{selectedDurationHours} Hours</span>
                  </div>
                </>
              )}
              <div className="flex justify-between text-slate-300">
                <span>Service Fee (Umurava)</span>
                <span className="font-semibold text-emerald-400">0 RWF (Free)</span>
              </div>
            </div>

            <div className="pt-3 border-t border-white/10 flex justify-between items-center">
              <div>
                <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400 block">
                  Total Agreed Price
                </span>
                <span className="text-2xl font-black font-['Outfit'] text-white">
                  {totalPrice.toLocaleString()} RWF
                </span>
              </div>
              <span className="text-[10px] text-emerald-300 bg-emerald-500/20 px-2 py-1 rounded-lg">
                Pay after service
              </span>
            </div>
          </div>
        </div>

        {/* Right Column: Interactive Booking Form */}
        <div className="md:col-span-7 bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-sm space-y-6">
          <div className="space-y-1">
            <h1 className="text-xl font-extrabold text-slate-900 font-['Outfit']">
              Schedule Your Service Appointment
            </h1>
            <p className="text-xs text-slate-500">
              Select date and time slot to verify availability in real-time.
            </p>
          </div>

          {/* Error Banner */}
          {errorMessage && (
            <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-800 flex items-start space-x-2.5 animate-in fade-in">
              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          <form onSubmit={handleBookingSubmit} className="space-y-5">
            
            {/* 1. Date Picker */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                1. Select Service Date
              </label>
              <div className="relative">
                <input
                  type="date"
                  min={todayStr}
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  required
                />
              </div>
            </div>

            {/* 2. Available Time Slots */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                  2. Choose Starting Time
                </label>
                {availLoading && (
                  <span className="text-[11px] text-slate-400 font-medium animate-pulse">
                    Checking calendar...
                  </span>
                )}
              </div>

              {/* Day off Notice */}
              {availabilityData?.isDayOff && (
                <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-800 flex items-center space-x-2">
                  <Info className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>Artisan has scheduled a day off on this date ({availabilityData.reason || 'Personal leave'}). Please select another day.</span>
                </div>
              )}

              {/* Non-working day */}
              {availabilityData && !availabilityData.isWorkingDay && !availabilityData.isDayOff && (
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-600 flex items-center space-x-2">
                  <Info className="w-4 h-4 text-slate-400 shrink-0" />
                  <span>Artisan does not have recurring working hours on this day of the week.</span>
                </div>
              )}

              {/* Slot chips */}
              {!availLoading && availabilityData?.availableSlots?.length > 0 && (
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 pt-1">
                  {availabilityData.availableSlots.map((slot) => {
                    const isSelected = selectedStartTime === slot;
                    return (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => setSelectedStartTime(slot)}
                        className={`py-2 px-3 rounded-xl text-xs font-bold transition-all border ${
                          isSelected
                            ? 'bg-rwanda-green text-white border-rwanda-green shadow-sm scale-102'
                            : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200'
                        }`}
                      >
                        {slot}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* No slots remaining */}
              {!availLoading && availabilityData && availabilityData.isWorkingDay && availabilityData.availableSlots?.length === 0 && (
                <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-700">
                  All slots for this day are currently booked. Please pick an alternative date.
                </div>
              )}

              {selectedStartTime && (
                <p className="text-[11px] text-emerald-700 font-semibold pt-1">
                  Selected window: {selectedStartTime} to {selectedEndTime} (CAT)
                </p>
              )}
            </div>

            {/* 3. Duration Selector (if hourly) */}
            {artisan.priceType === 'HOURLY' && (
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                  3. Estimated Duration (Hours)
                </label>
                <div className="flex items-center space-x-3">
                  {[1, 2, 3, 4, 6].map((hrs) => (
                    <button
                      key={hrs}
                      type="button"
                      onClick={() => setSelectedDurationHours(hrs)}
                      className={`flex-1 py-2 rounded-xl text-xs font-bold border transition-colors ${
                        selectedDurationHours === hrs
                          ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {hrs} hr{hrs > 1 ? 's' : ''}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* 4. Location Details */}
            <div className="space-y-3">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                4. Service Location in Kigali
              </label>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <span className="text-[11px] text-slate-500 font-medium block mb-1">District</span>
                  <select
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    {RWANDA_DISTRICTS.map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <span className="text-[11px] text-slate-500 font-medium block mb-1">Sector (Optional)</span>
                  <input
                    type="text"
                    value={sector}
                    onChange={(e) => setSector(e.target.value)}
                    placeholder="e.g. Kimironko, Remera, Kacyiru"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div>
                <span className="text-[11px] text-slate-500 font-medium block mb-1">Street Address or Landmark</span>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="e.g. KG 14 Ave, House 12 (Near Kimironko Market)"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  required
                />
              </div>
            </div>

            {/* 5. Job Description */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                5. Describe the Problem or Work Needed
              </label>
              <textarea
                rows={3}
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                placeholder="Explain the specific issue, equipment type, materials needed, or specific requests..."
                className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                required
              />
            </div>

            {/* Submit CTA */}
            <button
              type="submit"
              disabled={submitting || availLoading || !selectedStartTime}
              className="w-full py-3.5 rounded-xl bg-gradient-to-r from-rwanda-green to-rwanda-green-dark text-white font-bold text-sm shadow-lg shadow-emerald-950/15 hover:brightness-105 active:scale-98 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
            >
              {submitting ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                  <span>Securing Time Slot...</span>
                </>
              ) : (
                <>
                  <span>Request Booking ({totalPrice.toLocaleString()} RWF)</span>
                  <ChevronRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
