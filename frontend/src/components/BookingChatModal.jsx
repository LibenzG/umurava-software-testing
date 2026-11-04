import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Send,
  MessageSquare,
  Lock,
  Clock,
  CheckCheck,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import {
  getBookingMessages,
  sendBookingMessage,
  markBookingMessagesAsRead,
} from '../api/booking.api';
import Avatar from './common/Avatar';

export default function BookingChatModal({ booking, currentUserId, currentUserRole, onClose }) {
  const [messages, setMessages] = useState([]);
  const [chatMeta, setChatMeta] = useState(null);
  const [newText, setNewText] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(null);
  const messagesEndRef = useRef(null);

  const isCompletedOrCancelled =
    booking.status === 'COMPLETED' || booking.status === 'CANCELLED';
  const isAdmin = currentUserRole === 'ADMIN';
  const isReadOnly = isCompletedOrCancelled || isAdmin || chatMeta?.isReadOnly;

  const scrollToBottom = (smooth = true) => {
    messagesEndRef.current?.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto' });
  };

  const loadMessages = async (initial = false) => {
    try {
      if (initial) setLoading(true);
      const res = await getBookingMessages(booking.id, { limit: 100 });
      if (res.data?.success) {
        setMessages(res.data.data.messages || []);
        setChatMeta(res.data.data.chatMetadata || null);
        // Automatically mark read
        if (!isAdmin) {
          markBookingMessagesAsRead(booking.id).catch(() => {});
        }
      }
    } catch (err) {
      if (initial) {
        setError(err.response?.data?.message || 'Failed to load booking messages');
      }
    } finally {
      if (initial) {
        setLoading(false);
        setTimeout(() => scrollToBottom(false), 100);
      }
    }
  };

  // Initial load and 5-second polling
  useEffect(() => {
    loadMessages(true);

    const interval = setInterval(() => {
      loadMessages(false);
    }, 5000);

    return () => clearInterval(interval);
  }, [booking.id]);

  useEffect(() => {
    scrollToBottom(true);
  }, [messages.length]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    const trimmed = newText.trim();
    if (!trimmed || sending || isReadOnly) return;

    try {
      setSending(true);
      setError(null);
      const res = await sendBookingMessage(booking.id, { content: trimmed });
      if (res.data?.success) {
        setMessages((prev) => [...prev, res.data.data]);
        setNewText('');
        setTimeout(() => scrollToBottom(true), 50);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to send message');
    } finally {
      setSending(false);
    }
  };

  const partnerName =
    currentUserRole === 'CLIENT'
      ? booking.artisanProfile?.user?.fullName || 'Artisan'
      : booking.client?.fullName || 'Client';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl h-[650px] max-h-[90vh] flex flex-col overflow-hidden border border-gray-100 animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-emerald-800 to-teal-900 text-white flex items-center justify-between shadow-sm">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-full bg-emerald-700/60 flex items-center justify-center border border-emerald-500/30">
              <MessageSquare className="w-5 h-5 text-emerald-300" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="font-semibold text-lg leading-tight text-white">{partnerName}</h3>
                <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-700/50 text-emerald-200 border border-emerald-600/30">
                  #{booking.bookingNumber}
                </span>
              </div>
              <p className="text-xs text-emerald-200/80">
                {booking.serviceDescription?.slice(0, 45)}...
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

        {/* Status / Read-only notice banner */}
        {isReadOnly && (
          <div className="bg-amber-50 border-b border-amber-200 px-4 py-2.5 flex items-center space-x-2 text-amber-800 text-xs">
            <Lock className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              {isAdmin
                ? 'Admin mode: You have read-only visibility into this booking communication.'
                : `Chat is read-only because this booking is marked as ${booking.status.toLowerCase()}.`}
            </span>
          </div>
        )}

        {/* Message Thread */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 bg-slate-50">
          {loading ? (
            <div className="flex flex-col items-center justify-center h-full text-gray-400 space-y-2">
              <RefreshCw className="w-6 h-6 animate-spin text-emerald-600" />
              <p className="text-sm">Connecting to secure chat...</p>
            </div>
          ) : messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center px-4 py-8 text-gray-500">
              <div className="w-14 h-14 rounded-full bg-emerald-100 flex items-center justify-center mb-3">
                <MessageSquare className="w-7 h-7 text-emerald-600" />
              </div>
              <h4 className="font-medium text-gray-800 text-base mb-1">Direct Booking Discussion</h4>
              <p className="text-xs text-gray-500 max-w-sm">
                Discuss directions, specific tools, materials, or arrival timing. Messages are saved securely for this booking.
              </p>
            </div>
          ) : (
            messages.map((msg) => {
              const isMine = msg.senderId === currentUserId;
              const formattedTime = new Date(msg.createdAt).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              });

              return (
                <div
                  key={msg.id}
                  className={`flex items-end space-x-2 ${
                    isMine ? 'justify-end' : 'justify-start'
                  }`}
                >
                  {!isMine && (
                    <Avatar
                      src={msg.sender?.avatarUrl}
                      name={msg.sender?.fullName || 'User'}
                      size="sm"
                    />
                  )}

                  <div
                    className={`max-w-[78%] sm:max-w-[70%] rounded-2xl px-4 py-2.5 text-sm shadow-sm ${
                      isMine
                        ? 'bg-emerald-700 text-white rounded-br-none'
                        : 'bg-white text-gray-800 border border-gray-100 rounded-bl-none'
                    }`}
                  >
                    {!isMine && (
                      <p className="text-[11px] font-semibold text-emerald-800 mb-1">
                        {msg.sender?.fullName}
                      </p>
                    )}
                    {/* Render sanitized text safely */}
                    <p className="whitespace-pre-wrap break-words leading-relaxed">
                      {msg.content}
                    </p>
                    <div
                      className={`flex items-center justify-end space-x-1 mt-1 text-[10px] ${
                        isMine ? 'text-emerald-200' : 'text-gray-400'
                      }`}
                    >
                      <Clock className="w-2.5 h-2.5" />
                      <span>{formattedTime}</span>
                      {isMine && msg.isRead && (
                        <CheckCheck className="w-3 h-3 text-emerald-300 ml-1" />
                      )}
                    </div>
                  </div>

                  {isMine && (
                    <Avatar
                      src={msg.sender?.avatarUrl}
                      name={msg.sender?.fullName || 'You'}
                      size="sm"
                    />
                  )}
                </div>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Error message alert */}
        {error && (
          <div className="bg-rose-50 border-t border-rose-200 px-4 py-2 flex items-center space-x-2 text-rose-700 text-xs">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Input Bar */}
        {!isReadOnly ? (
          <form
            onSubmit={handleSendMessage}
            className="p-3 sm:p-4 bg-white border-t border-gray-100 flex items-center space-x-2"
          >
            <input
              type="text"
              value={newText}
              onChange={(e) => setNewText(e.target.value)}
              placeholder="Type your message..."
              maxLength={1000}
              disabled={sending}
              className="flex-1 px-4 py-2.5 text-sm bg-slate-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white transition-all disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={sending || !newText.trim()}
              className="px-4 py-2.5 bg-emerald-700 hover:bg-emerald-800 disabled:bg-gray-300 text-white rounded-xl font-medium text-sm transition-colors flex items-center space-x-1.5 shadow-sm"
            >
              <span>Send</span>
              <Send className="w-4 h-4" />
            </button>
          </form>
        ) : (
          <div className="p-3 bg-gray-50 border-t border-gray-100 text-center text-xs text-gray-500 font-medium">
            Messaging is closed for this booking
          </div>
        )}
      </div>
    </div>
  );
}
