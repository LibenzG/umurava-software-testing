import React, { useState } from 'react';
import {
  X,
  CreditCard,
  Smartphone,
  Banknote,
  CheckCircle2,
  AlertTriangle,
  Printer,
  ShieldCheck,
  Info,
  RefreshCw,
} from 'lucide-react';
import { initiatePayment } from '../api/booking.api';

export default function PaymentModal({ booking, onClose, onPaymentSuccess }) {
  const [method, setMethod] = useState('MTN_MOMO');
  const [phone, setPhone] = useState(booking.client?.phone || '0788123456');
  const [simulateFailure, setSimulateFailure] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [receipt, setReceipt] = useState(null);

  const handleSubmitPayment = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      setError(null);

      const payload = {
        method,
        phoneNumber: method !== 'CASH' ? phone : undefined,
        simulateFailure,
      };

      const res = await initiatePayment(booking.id, payload);

      if (res?.success) {
        const payment = res.data?.payment;
        if (payment) {
          setReceipt(payment);
        }
        if (onPaymentSuccess) {
          onPaymentSuccess(payment);
        }
      }
    } catch (err) {
      const msg =
        err?.message ||
        (typeof err?.error === 'string' ? err.error : null) ||
        'Payment failed to process';
      setError(msg);
      // If error payload included simulated failed payment record
      if (err?.error?.payment) {
        setReceipt(err.error.payment);
      }
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 print:p-0 print:bg-white print:static">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden border border-gray-100 animate-in fade-in zoom-in-95 duration-200 print:shadow-none print:border-none print:max-w-none">
        
        {/* Modal Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-emerald-800 to-teal-900 text-white flex items-center justify-between print:hidden">
          <div className="flex items-center space-x-2.5">
            <div className="w-9 h-9 rounded-full bg-emerald-700/60 flex items-center justify-center border border-emerald-500/30">
              <CreditCard className="w-5 h-5 text-emerald-300" />
            </div>
            <div>
              <h3 className="font-semibold text-lg leading-tight">
                {receipt ? 'Payment Receipt' : 'Service Settlement'}
              </h3>
              <p className="text-xs text-emerald-200">
                Booking #{booking.bookingNumber}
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

        {/* Prominent Simulated Demo Notice Banner */}
        <div className="bg-amber-500/10 border-b border-amber-500/20 px-4 py-2 flex items-center space-x-2 text-amber-800 text-xs font-medium">
          <Info className="w-4 h-4 text-amber-600 shrink-0" />
          <span>
            <strong>SIMULATED PAYMENT MODE:</strong> AUCA Software Modeling class demonstration. No real currency is deducted.
          </span>
        </div>

        {/* Content Area */}
        <div className="p-6">
          {receipt ? (
            /* ================= RECEIPT VIEW ================= */
            <div className="space-y-5">
              <div
                className={`p-4 rounded-xl text-center border ${
                  receipt.status === 'PAID'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : receipt.status === 'PENDING'
                    ? 'bg-blue-50 border-blue-200 text-blue-900'
                    : 'bg-rose-50 border-rose-200 text-rose-900'
                }`}
              >
                {receipt.status === 'PAID' ? (
                  <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto mb-2" />
                ) : receipt.status === 'PENDING' ? (
                  <Banknote className="w-12 h-12 text-blue-600 mx-auto mb-2" />
                ) : (
                  <AlertTriangle className="w-12 h-12 text-rose-600 mx-auto mb-2" />
                )}

                <h4 className="text-lg font-bold">
                  {receipt.status === 'PAID'
                    ? 'Payment Confirmed'
                    : receipt.status === 'PENDING'
                    ? 'Cash Settlement Pending'
                    : 'Payment Simulation Failed'}
                </h4>
                <p className="text-xs mt-0.5 opacity-90">
                  {receipt.status === 'PAID'
                    ? 'Transaction recorded and verified in Umurava ledger'
                    : receipt.status === 'PENDING'
                    ? 'Awaiting artisan physical cash receipt confirmation'
                    : receipt.failureReason || 'Simulated provider failure prompt'}
                </p>
              </div>

              {/* Printable Receipt Card */}
              <div className="border border-gray-200 rounded-xl p-5 bg-slate-50/70 space-y-3 font-mono text-xs">
                <div className="flex justify-between pb-2 border-b border-gray-200 text-gray-500">
                  <span>RECEIPT REFERENCE</span>
                  <span className="font-bold text-gray-900">{receipt.transactionRef || 'N/A'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Booking Ref:</span>
                  <span className="font-semibold text-gray-800">#{booking.bookingNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Artisan:</span>
                  <span className="font-semibold text-gray-800">
                    {booking.artisanProfile?.user?.fullName || 'Artisan'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Service:</span>
                  <span className="text-gray-800 truncate max-w-[200px]">
                    {booking.serviceDescription}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Method:</span>
                  <span className="font-semibold text-gray-800">{receipt.method}</span>
                </div>
                {receipt.phoneNumber && (
                  <div className="flex justify-between">
                    <span className="text-gray-500">Payer Mobile:</span>
                    <span className="text-gray-800">{receipt.phoneNumber}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-gray-500">Timestamp:</span>
                  <span className="text-gray-800">
                    {new Date(receipt.paidAt || receipt.createdAt).toLocaleString('en-RW', {
                      timeZone: 'Africa/Kigali',
                    })} (CAT)
                  </span>
                </div>

                <div className="pt-3 border-t border-gray-200 flex justify-between items-center text-sm font-sans">
                  <span className="font-bold text-gray-700">Total Settled:</span>
                  <span className="text-xl font-extrabold text-emerald-800">
                    {receipt.amount?.toLocaleString()} RWF
                  </span>
                </div>

                <div className="pt-2 text-center text-[10px] text-gray-400 font-sans uppercase tracking-widest border-t border-dashed border-gray-300">
                  ** UMURAVA RWANDA • ACADEMIC SIMULATION • AUCA 2026 **
                </div>
              </div>

              {/* Action buttons */}
              <div className="flex items-center space-x-3 pt-2 print:hidden">
                <button
                  type="button"
                  onClick={handlePrint}
                  className="flex-1 py-2.5 px-4 border border-gray-300 hover:bg-gray-50 text-gray-700 rounded-xl font-medium text-sm transition-colors flex items-center justify-center space-x-2"
                >
                  <Printer className="w-4 h-4 text-gray-600" />
                  <span>Print Receipt</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 py-2.5 px-4 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl font-medium text-sm transition-colors shadow-sm"
                >
                  Done
                </button>
              </div>
            </div>
          ) : (
            /* ================= PAYMENT INITIATION FORM ================= */
            <form onSubmit={handleSubmitPayment} className="space-y-5">
              {/* Agreed Price Display */}
              <div className="p-4 bg-emerald-50/70 border border-emerald-100 rounded-xl flex items-center justify-between">
                <div>
                  <span className="text-xs text-emerald-800 font-medium">Agreed Service Price</span>
                  <div className="text-2xl font-black text-emerald-950">
                    {booking.agreedPrice?.toLocaleString()} RWF
                  </div>
                </div>
                <div className="text-right">
                  <span className="inline-flex items-center space-x-1 text-[11px] font-semibold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                    <ShieldCheck className="w-3 h-3" />
                    <span>Fixed by Engine</span>
                  </span>
                  <p className="text-[10px] text-gray-500 mt-1">Non-modifiable rate</p>
                </div>
              </div>

              {/* Payment Method Selector */}
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-2">
                  Select Settlement Method
                </label>
                <div className="grid grid-cols-3 gap-2.5">
                  {/* MTN Mobile Money */}
                  <button
                    type="button"
                    onClick={() => {
                      setMethod('MTN_MOMO');
                      if (!phone.startsWith('078') && !phone.startsWith('079')) {
                        setPhone('0788123456');
                      }
                    }}
                    className={`p-3 rounded-xl border text-center transition-all flex flex-col items-center justify-center space-y-1.5 ${
                      method === 'MTN_MOMO'
                        ? 'border-yellow-500 bg-yellow-50/60 ring-2 ring-yellow-400 text-yellow-950 font-semibold'
                        : 'border-gray-200 hover:border-gray-300 text-gray-600 bg-white'
                    }`}
                  >
                    <Smartphone className="w-5 h-5 text-yellow-600" />
                    <span className="text-xs">MTN MoMo</span>
                    <span className="text-[10px] text-gray-500">078 / 079</span>
                  </button>

                  {/* Airtel Money */}
                  <button
                    type="button"
                    onClick={() => {
                      setMethod('AIRTEL_MONEY');
                      if (!phone.startsWith('072') && !phone.startsWith('073')) {
                        setPhone('0728123456');
                      }
                    }}
                    className={`p-3 rounded-xl border text-center transition-all flex flex-col items-center justify-center space-y-1.5 ${
                      method === 'AIRTEL_MONEY'
                        ? 'border-rose-500 bg-rose-50/60 ring-2 ring-rose-400 text-rose-950 font-semibold'
                        : 'border-gray-200 hover:border-gray-300 text-gray-600 bg-white'
                    }`}
                  >
                    <Smartphone className="w-5 h-5 text-rose-600" />
                    <span className="text-xs">Airtel Money</span>
                    <span className="text-[10px] text-gray-500">072 / 073</span>
                  </button>

                  {/* Cash */}
                  <button
                    type="button"
                    onClick={() => setMethod('CASH')}
                    className={`p-3 rounded-xl border text-center transition-all flex flex-col items-center justify-center space-y-1.5 ${
                      method === 'CASH'
                        ? 'border-emerald-600 bg-emerald-50/60 ring-2 ring-emerald-500 text-emerald-950 font-semibold'
                        : 'border-gray-200 hover:border-gray-300 text-gray-600 bg-white'
                    }`}
                  >
                    <Banknote className="w-5 h-5 text-emerald-700" />
                    <span className="text-xs">Cash Handover</span>
                    <span className="text-[10px] text-gray-500">In Person</span>
                  </button>
                </div>
              </div>

              {/* Phone Input for Mobile Money */}
              {method !== 'CASH' && (
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    {method === 'MTN_MOMO' ? 'MTN MoMo Phone Number' : 'Airtel Money Phone Number'}
                  </label>
                  <div className="relative">
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder={method === 'MTN_MOMO' ? '078XXXXXXX' : '072XXXXXXX'}
                      required
                      className="w-full px-4 py-2.5 text-sm border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600 font-mono"
                    />
                    <span className="absolute right-3 top-2.5 text-xs text-gray-400">
                      Rwanda (+250)
                    </span>
                  </div>
                  <p className="text-[11px] text-gray-500 mt-1">
                    {method === 'MTN_MOMO'
                      ? 'Rwandan MTN numbers start with 078 or 079'
                      : 'Rwandan Airtel numbers start with 072 or 073'}
                  </p>
                </div>
              )}

              {/* Demo Simulation Toggle */}
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5">
                <label className="flex items-center space-x-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={simulateFailure}
                    onChange={(e) => setSimulateFailure(e.target.checked)}
                    className="w-4 h-4 text-rose-600 rounded border-gray-300 focus:ring-rose-500"
                  />
                  <span className="text-xs font-medium text-gray-700">
                    Simulate Provider Failure (Test rejection / insufficient funds)
                  </span>
                </label>
                <p className="text-[11px] text-gray-400 pl-6">
                  Tip: Entering a phone number ending in <code className="bg-gray-200 px-1 rounded">000</code> also triggers simulation failure.
                </p>
              </div>

              {/* Error Alert */}
              {error && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-start space-x-2 text-rose-800 text-xs">
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl font-bold text-sm transition-all shadow-md hover:shadow-lg disabled:opacity-60 flex items-center justify-center space-x-2"
              >
                {loading ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Processing Simulated Payment...</span>
                  </>
                ) : method === 'CASH' ? (
                  <>
                    <Banknote className="w-4 h-4" />
                    <span>Initiate Cash Settlement ({booking.agreedPrice?.toLocaleString()} RWF)</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4" />
                    <span>Pay {booking.agreedPrice?.toLocaleString()} RWF (Simulated)</span>
                  </>
                )}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
