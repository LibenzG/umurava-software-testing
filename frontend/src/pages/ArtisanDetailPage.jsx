import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { getArtisanById } from '../api/artisan.api';
import { useAuth } from '../context/AuthContext';
import Avatar from '../components/common/Avatar';
import { 
  ShieldCheck, 
  MapPin, 
  Star, 
  Coins, 
  Clock, 
  Calendar, 
  Image as ImageIcon, 
  MessageSquare, 
  ArrowLeft,
  X,
  AlertCircle,
  Briefcase,
  CheckCircle2
} from 'lucide-react';

const DAYS_OF_WEEK = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export default function ArtisanDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated, role } = useAuth();

  const [artisan, setArtisan] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Lightbox Modal State
  const [lightboxImage, setLightboxImage] = useState(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    getArtisanById(id)
      .then((res) => {
        if (res.success && res.data) {
          setArtisan(res.data);
        } else {
          setError(res.message || 'Artisan profile not found.');
        }
      })
      .catch((err) => {
        setError(err.message || 'Artisan not found or account is pending verification.');
      })
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-20 text-center space-y-4">
        <div className="w-12 h-12 border-4 border-rwanda-green/30 border-t-rwanda-green rounded-full animate-spin mx-auto"></div>
        <p className="text-sm text-slate-500 font-medium">Loading artisan credentials...</p>
      </div>
    );
  }

  if (error || !artisan) {
    return (
      <div className="max-w-md mx-auto my-16 px-6 py-12 bg-white rounded-3xl border border-slate-200 text-center space-y-4 shadow-sm">
        <div className="w-14 h-14 bg-amber-50 text-amber-600 rounded-2xl flex items-center justify-center mx-auto">
          <AlertCircle className="w-7 h-7" />
        </div>
        <h2 className="text-2xl font-bold font-['Outfit'] text-slate-900">Artisan Profile Unavailable</h2>
        <p className="text-sm text-slate-600 leading-relaxed">{error || 'This artisan could not be loaded.'}</p>
        <Link
          to="/search"
          className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-rwanda-green text-white text-xs font-semibold hover:brightness-105"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Browse Available Artisans</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      
      {/* Back button */}
      <div>
        <Link
          to="/search"
          className="inline-flex items-center space-x-1.5 text-xs font-bold text-slate-500 hover:text-rwanda-green transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Artisan Directory</span>
        </Link>
      </div>

      {/* Main Profile Header Card */}
      <div className="bg-white rounded-3xl border border-slate-200/80 p-8 shadow-sm space-y-6">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-6 pb-6 border-b border-slate-100">
          
          <div className="flex flex-col sm:flex-row items-center sm:items-start space-y-4 sm:space-y-0 sm:space-x-6 text-center sm:text-left">
            <Avatar
              src={artisan.user?.avatarUrl}
              name={artisan.user?.fullName}
              size="xl"
              className="w-24 h-24 !rounded-3xl ring-4 ring-emerald-500/20 shadow-md"
            />
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 font-['Outfit']">
                  {artisan.user?.fullName}
                </h1>
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-emerald-100 text-emerald-800">
                  <ShieldCheck className="w-3.5 h-3.5 mr-1 text-emerald-600" />
                  VERIFIED PRO
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 text-xs text-slate-600 font-medium">
                <span className="px-3 py-1 rounded-lg bg-slate-100 text-slate-800 font-semibold">
                  {artisan.category?.name}
                </span>
                <span className="flex items-center">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 mr-1" />
                  {artisan.district}, {artisan.sector}
                </span>
                <span className="flex items-center text-amber-500 font-bold">
                  <Star className="w-3.5 h-3.5 fill-current mr-1" />
                  {artisan.averageRating ? artisan.averageRating.toFixed(1) : '5.0'} ({artisan.totalReviews || 0} reviews)
                </span>
              </div>
            </div>
          </div>

          {/* Pricing & Booking CTA */}
          <div className="flex flex-col sm:items-end justify-center space-y-3 p-4 bg-slate-50 rounded-2xl border border-slate-100 text-center sm:text-right">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Service Pricing
              </span>
              <p className="text-2xl font-black text-slate-900 font-['Outfit']">
                {artisan.startingPrice ? `${artisan.startingPrice.toLocaleString()} RWF` : 'Custom Quote'}
                <span className="text-xs font-normal text-slate-500 ml-1">
                  {artisan.priceType === 'HOURLY' ? '/ hour' : ' fixed rate'}
                </span>
              </p>
            </div>

            {/* Book Now Button conditional behavior */}
            {isAuthenticated ? (
              role === 'CLIENT' ? (
                <Link
                  to={`/book/${artisan.id}`}
                  className="w-full sm:w-auto inline-flex items-center justify-center space-x-2 px-6 py-3 rounded-xl bg-gradient-to-r from-rwanda-green to-rwanda-green-light hover:brightness-105 active:scale-95 text-white font-bold text-xs shadow-md transition-all"
                >
                  <Calendar className="w-4 h-4 text-rwanda-yellow" />
                  <span>Book This Artisan</span>
                </Link>
              ) : (
                <span className="text-xs text-slate-400 italic">
                  (Booking is reserved for Client accounts)
                </span>
              )
            ) : (
              <Link
                to={`/book/${artisan.id}`}
                className="w-full sm:w-auto inline-flex items-center justify-center space-x-2 px-6 py-3 rounded-xl bg-rwanda-green hover:brightness-105 text-white font-bold text-xs shadow-md transition-all"
              >
                <Calendar className="w-4 h-4 text-rwanda-yellow" />
                <span>Book This Artisan</span>
              </Link>
            )}
          </div>
        </div>

        {/* About & Credentials */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
          <div className="md:col-span-2 space-y-4">
            <h2 className="text-base font-bold text-slate-900 font-['Outfit']">
              About the Artisan
            </h2>
            <p className="text-sm text-slate-700 leading-relaxed">
              {artisan.bio || 'No personal biography provided yet.'}
            </p>
            {artisan.address && (
              <div className="p-3 bg-slate-50 rounded-xl text-xs text-slate-600 flex items-center space-x-2">
                <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
                <span><strong>Service Center / Workshop:</strong> {artisan.address}</span>
              </div>
            )}
          </div>

          <div className="space-y-3">
            <h2 className="text-base font-bold text-slate-900 font-['Outfit']">
              Experience & Credentials
            </h2>
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Experience:</span>
                <span className="font-bold text-slate-800">{artisan.yearsOfExperience} Years Active</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Trade Vetting:</span>
                <span className="font-bold text-emerald-700">RTB / AUCA Verified</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Pricing Model:</span>
                <span className="font-bold text-slate-800">{artisan.priceType}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Portfolio Gallery Section */}
      <div className="bg-white rounded-3xl border border-slate-200/80 p-8 shadow-sm space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <ImageIcon className="w-5 h-5 text-rwanda-green" />
            <h2 className="text-lg font-bold text-slate-900 font-['Outfit']">
              Work Portfolio & Past Projects ({artisan.portfolioImages?.length || 0})
            </h2>
          </div>
          <span className="text-xs text-slate-400">Click image to enlarge</span>
        </div>

        {artisan.portfolioImages?.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {artisan.portfolioImages.map((img) => (
              <div
                key={img.id}
                onClick={() => setLightboxImage(img)}
                className="group relative cursor-pointer overflow-hidden rounded-2xl bg-slate-100 aspect-square shadow-xs hover:shadow-lg transition-all"
              >
                <img
                  src={img.imageUrl}
                  alt={img.title || 'Artisan Project'}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 via-transparent opacity-0 group-hover:opacity-100 transition-opacity p-3 flex flex-col justify-end text-white">
                  <p className="font-bold text-xs truncate">{img.title || 'Portfolio Work'}</p>
                  {img.caption && <p className="text-[10px] text-slate-300 line-clamp-1">{img.caption}</p>}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-8 text-center text-xs text-slate-400 italic bg-slate-50 rounded-2xl border border-slate-100">
            No portfolio images uploaded by this artisan yet.
          </div>
        )}
      </div>

      {/* Availability Schedule Section */}
      <div className="bg-white rounded-3xl border border-slate-200/80 p-8 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center space-x-2">
            <Calendar className="w-5 h-5 text-amber-500" />
            <h2 className="text-lg font-bold text-slate-900 font-['Outfit']">
              Working Availability Schedule
            </h2>
          </div>
          <Link
            to={`/book/${artisan.id}`}
            className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-emerald-700 text-white text-xs font-bold hover:brightness-105 shadow-xs"
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Select & Book a Slot</span>
          </Link>
        </div>

        {artisan.availabilitySlots?.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
            {artisan.availabilitySlots.map((slot) => (
              <div key={slot.id} className="p-3 bg-emerald-50/60 rounded-2xl border border-emerald-100 text-center space-y-1">
                <span className="text-xs font-bold text-slate-800 block">
                  {DAYS_OF_WEEK[slot.dayOfWeek] || 'Day'}
                </span>
                <span className="text-[11px] text-emerald-700 font-semibold block">
                  {slot.startTime} - {slot.endTime}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-6 bg-slate-50 rounded-2xl text-xs text-slate-500">
            Standard working hours: Monday to Saturday, 08:00 - 17:00 (CAT).
          </div>
        )}
      </div>

      {/* Verified Client Reviews & Ratings Section */}
      <div className="bg-white rounded-3xl border border-slate-200/80 p-8 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-100">
          <div>
            <div className="flex items-center space-x-2">
              <Star className="w-6 h-6 text-amber-400 fill-amber-400" />
              <h2 className="text-xl font-bold text-slate-900 font-['Outfit']">
                Client Reviews & Ratings
              </h2>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Verified feedback submitted exclusively by clients following completed bookings.
            </p>
          </div>

          <div className="flex items-center space-x-3 bg-amber-50 px-4 py-2.5 rounded-2xl border border-amber-200/60">
            <div className="text-2xl font-black text-amber-900">
              {artisan.averageRating ? artisan.averageRating.toFixed(1) : '5.0'}
            </div>
            <div className="text-xs">
              <div className="flex text-amber-400">
                {[1, 2, 3, 4, 5].map((s) => (
                  <Star
                    key={s}
                    className={`w-3.5 h-3.5 ${
                      (artisan.averageRating || 5) >= s ? 'fill-amber-400' : 'text-slate-200'
                    }`}
                  />
                ))}
              </div>
              <span className="text-slate-500 font-medium">
                {artisan.totalReviews || artisan.reviews?.length || 0} verified reviews
              </span>
            </div>
          </div>
        </div>

        {/* Reviews List */}
        {artisan.reviews && artisan.reviews.length > 0 ? (
          <div className="space-y-4">
            {artisan.reviews.map((rev) => (
              <div
                key={rev.id}
                className="p-5 rounded-2xl border border-slate-100 bg-slate-50/60 space-y-3"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-3">
                    <Avatar
                      src={rev.client?.avatarUrl}
                      name={rev.client?.fullName || 'Client'}
                      size="sm"
                    />
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">
                        {rev.client?.fullName || 'Verified Client'}
                      </h4>
                      <p className="text-[11px] text-slate-400">
                        {new Date(rev.createdAt).toLocaleDateString('en-RW', {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                        })}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center space-x-1 bg-white px-2 py-1 rounded-lg border border-slate-200 shadow-2xs">
                    <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                    <span className="text-xs font-bold text-slate-800">{rev.rating}</span>
                  </div>
                </div>

                <p className="text-sm text-slate-700 leading-relaxed font-sans">
                  "{rev.comment}"
                </p>

                {/* Artisan Reply if present */}
                {rev.artisanReply && (
                  <div className="mt-3 p-3.5 bg-emerald-50/80 border border-emerald-200/80 rounded-xl space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-emerald-900 flex items-center space-x-1">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Artisan Response</span>
                      </span>
                      {rev.artisanRepliedAt && (
                        <span className="text-[10px] text-emerald-700/70">
                          {new Date(rev.artisanRepliedAt).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-emerald-800 leading-relaxed">
                      {rev.artisanReply}
                    </p>
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="py-12 text-center space-y-2">
            <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center mx-auto text-slate-400">
              <Star className="w-6 h-6" />
            </div>
            <h4 className="text-sm font-semibold text-slate-700">No Reviews Yet</h4>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              This artisan has verified credentials and is ready for appointments. Be the first to book and leave a review!
            </p>
          </div>
        )}
      </div>

      {/* Lightbox Modal */}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in"
          onClick={() => setLightboxImage(null)}
        >
          <div
            className="relative max-w-3xl w-full bg-slate-900 rounded-3xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setLightboxImage(null)}
              className="absolute top-4 right-4 z-10 p-2 rounded-full bg-black/50 text-white hover:bg-black transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
            <img
              src={lightboxImage.imageUrl}
              alt={lightboxImage.title || 'Work'}
              className="w-full max-h-[70vh] object-contain bg-black"
            />
            <div className="p-6 bg-slate-900 text-white space-y-1">
              <h3 className="font-bold text-lg font-['Outfit']">{lightboxImage.title || 'Portfolio Work'}</h3>
              {lightboxImage.caption && <p className="text-sm text-slate-400">{lightboxImage.caption}</p>}
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
