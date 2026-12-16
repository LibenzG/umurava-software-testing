import React, { useState } from 'react';
import { X, Star, MessageSquare, CheckCircle2, AlertCircle, RefreshCw } from 'lucide-react';
import { createBookingReview } from '../api/booking.api';

export default function ReviewModal({ booking, onClose, onReviewSubmitted }) {
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!comment.trim() || comment.trim().length < 5) {
      setError('Please provide at least a brief feedback sentence (5+ characters).');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const res = await createBookingReview(booking.id, {
        rating,
        comment: comment.trim(),
      });

      if (res?.success) {
        setSuccess(true);
        if (onReviewSubmitted) {
          onReviewSubmitted(res.data?.review);
        }
        setTimeout(() => {
          onClose();
        }, 1500);
      }
    } catch (err) {
      setError(
        err?.message ||
        (typeof err?.error === 'string' ? err.error : null) ||
        'Failed to submit review'
      );
    } finally {
      setLoading(false);
    }
  };

  const ratingLabels = {
    1: 'Poor / Unsatisfactory',
    2: 'Fair / Below Expectation',
    3: 'Average / Acceptable',
    4: 'Good / High Quality',
    5: 'Excellent / Exceeded Expectations',
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden border border-gray-100 animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-emerald-800 to-teal-900 text-white flex items-center justify-between">
          <div className="flex items-center space-x-2.5">
            <div className="w-9 h-9 rounded-full bg-emerald-700/60 flex items-center justify-center border border-emerald-500/30">
              <Star className="w-5 h-5 text-amber-300 fill-amber-300" />
            </div>
            <div>
              <h3 className="font-semibold text-lg leading-tight">Rate Your Experience</h3>
              <p className="text-xs text-emerald-200">
                {booking.artisanProfile?.user?.fullName || 'Artisan'} • #{booking.bookingNumber}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-white/80 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          {success ? (
            <div className="text-center py-8 space-y-3">
              <CheckCircle2 className="w-14 h-14 text-emerald-600 mx-auto animate-bounce" />
              <h4 className="text-lg font-bold text-gray-800">Thank You For Your Review!</h4>
              <p className="text-xs text-gray-500 max-w-xs mx-auto">
                Your verified rating helps other Rwandan households find top-quality local artisans.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Star Rating Selector */}
              <div className="text-center space-y-2">
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider">
                  Select Rating
                </label>
                <div className="flex items-center justify-center space-x-2">
                  {[1, 2, 3, 4, 5].map((star) => {
                    const isFilled = (hoverRating || rating) >= star;
                    return (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        onMouseEnter={() => setHoverRating(star)}
                        onMouseLeave={() => setHoverRating(0)}
                        className="p-1 transition-transform hover:scale-125 focus:outline-none"
                      >
                        <Star
                          className={`w-9 h-9 ${
                            isFilled
                              ? 'text-amber-400 fill-amber-400 drop-shadow'
                              : 'text-gray-200 hover:text-amber-200'
                          } transition-colors`}
                        />
                      </button>
                    );
                  })}
                </div>
                <p className="text-xs font-semibold text-amber-700">
                  {ratingLabels[hoverRating || rating]}
                </p>
              </div>

              {/* Comment Textarea */}
              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="block text-xs font-semibold text-gray-700">
                    Your Feedback
                  </label>
                  <span className="text-[11px] text-gray-400">
                    {comment.length}/500
                  </span>
                </div>
                <textarea
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Share details of your experience: punctuality, craftsmanship, cleanliness, attitude..."
                  rows={4}
                  maxLength={500}
                  required
                  className="w-full px-4 py-2.5 text-sm border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600 resize-none transition-all"
                />
              </div>

              {/* Error Alert */}
              {error && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-start space-x-2 text-rose-800 text-xs">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading || comment.trim().length < 5}
                className="w-full py-3 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl font-bold text-sm transition-all shadow-md hover:shadow-lg disabled:opacity-60 flex items-center justify-center space-x-2"
              >
                {loading ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Publishing Review...</span>
                  </>
                ) : (
                  <span>Submit Verified Review</span>
                )}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
