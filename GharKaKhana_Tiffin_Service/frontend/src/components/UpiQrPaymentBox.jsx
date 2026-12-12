import { useState } from 'react';
import { QrCode, ExternalLink, ShieldAlert, CheckCircle2, CreditCard } from 'lucide-react';
import { api } from '../api/client';

export default function UpiQrPaymentBox({
  order,
  upiQrDataUrl,
  paymentCapabilities,
  onOrderUpdated,
}) {
  const [utr, setUtr] = useState(order?.transactionRef || '');
  const [submitting, setSubmitting] = useState(false);
  const [rzpLoading, setRzpLoading] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [error, setError] = useState('');

  if (!order) return null;

  const isPaid = order.paymentStatus === 'PAID';

  const handleSubmitUtr = async (e) => {
    e.preventDefault();
    setError('');
    setFeedback(null);
    setSubmitting(true);
    try {
      const data = await api.post('/payments/upi/submit-utr', {
        orderId: order.id,
        transactionRef: utr.trim(),
      });
      setFeedback(data.message);
      onOrderUpdated(data.order);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRazorpayPay = async () => {
    setError('');
    setFeedback(null);
    setRzpLoading(true);
    try {
      const data = await api.post('/payments/razorpay/create-order', { orderId: order.id });
      if (!data.gatewayConfigured) {
        setFeedback(data.message);
        return;
      }

      if (!window.Razorpay) {
        const script = document.createElement('script');
        script.src = 'https://checkout.razorpay.com/v1/checkout.js';
        await new Promise((resolve, reject) => {
          script.onload = resolve;
          script.onerror = () => reject(new Error('Failed to load Razorpay Checkout SDK'));
          document.body.appendChild(script);
        });
      }

      const rzp = new window.Razorpay({
        key: data.keyId,
        amount: data.amountPaise,
        currency: data.currency,
        name: 'Ghar Ka Khana',
        description: `Order ${order.orderNumber}`,
        order_id: data.razorpayOrderId,
        prefill: {
          name: order.customerName,
          email: order.customerEmail,
          contact: order.customerPhone,
        },
        theme: { color: '#354b37' },
        handler: async (response) => {
          try {
            const verifyRes = await api.post('/payments/razorpay/verify', {
              orderId: order.id,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            setFeedback('Payment verified securely via Razorpay!');
            onOrderUpdated(verifyRes.order);
          } catch (err) {
            setError(err.message);
          }
        },
      });
      rzp.open();
    } catch (err) {
      setError(err.message);
    } finally {
      setRzpLoading(false);
    }
  };

  return (
    <div className="border border-[#e6e0d5] bg-white p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#eee9e0] pb-4">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-widest text-[#c65d32]">
            Secure Payment Verification
          </span>
          <h3 className="font-editorial text-xl font-bold text-[#29251f]">
            Pay ₹{order.totalAmount} — {order.orderNumber}
          </h3>
        </div>
        <span
          className={`rounded-full px-3 py-1 text-xs font-bold ${
            isPaid
              ? 'bg-emerald-100 text-emerald-800'
              : order.paymentStatus === 'VERIFICATION_REQUESTED'
              ? 'bg-amber-100 text-amber-800'
              : order.paymentStatus === 'FAILED'
              ? 'bg-red-100 text-red-800'
              : 'bg-[#f7f4ed] text-[#5c3d28]'
          }`}
        >
          Status: {order.paymentStatus}
        </span>
      </div>

      {isPaid ? (
        <div className="mt-4 flex items-center gap-3 border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900">
          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
          <div>
            <strong className="block">Payment Confirmed</strong>
            <span>
              Verified via {order.paymentVerifiedBy || 'Admin'}. Reference:{' '}
              {order.transactionRef || order.razorpayPaymentId || 'Confirmed'}
            </span>
          </div>
        </div>
      ) : order.paymentMethod === 'COD' ? (
        <div className="mt-4 border border-[#e6e0d5] bg-[#f7f4ed] p-4 text-xs text-[#5c3d28]">
          <strong>Cash on Delivery selected.</strong> Please keep ₹{order.totalAmount} ready at delivery, or scan the UPI QR below anytime if you prefer to pay via UPI.
        </div>
      ) : null}

      {!isPaid && (
        <div className="mt-5 grid gap-6 md:grid-cols-2">
          {/* Dynamic UPI QR + Link */}
          <div className="border border-[#e6e0d5] bg-[#f7f4ed] p-5">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#354b37]">
              <QrCode className="h-4 w-4" />
              Scan &amp; Pay via Any UPI App
            </div>
            <p className="mt-1 text-xs text-[#77736b]">
              UPI ID: <strong className="text-[#29251f]">{paymentCapabilities?.upiId || 'connect@9955303969'}</strong>
            </p>

            {upiQrDataUrl && (
              <div className="mt-4 inline-block border border-[#ded8cd] bg-white p-3">
                <img src={upiQrDataUrl} alt="Ghar Ka Khana UPI Payment QR Code" className="h-44 w-44" />
              </div>
            )}

            {order.upiLink && (
              <div className="mt-4">
                <a
                  href={order.upiLink}
                  className="inline-flex items-center gap-2 bg-[#354b37] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#253627]"
                >
                  Open UPI App to Pay ₹{order.totalAmount}
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            )}
          </div>

          {/* UTR Submission + Razorpay Status */}
          <div className="space-y-4">
            <div className="border border-amber-200 bg-amber-50 p-3.5 text-[11px] leading-relaxed text-amber-950">
              <div className="flex items-start gap-2">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                <div>
                  <strong>Honest Payment Verification:</strong> Clicking a UPI link or submitting a UTR does{' '}
                  <u>not</u> mark your order PAID automatically. Our admin verifies receipt in the UPI account (or via Razorpay server webhook) before confirming.
                </div>
              </div>
            </div>

            <form onSubmit={handleSubmitUtr} className="space-y-3 border border-[#e6e0d5] p-4">
              <label className="block text-xs font-bold text-[#29251f]">
                Submit UPI Transaction / UTR Reference Number
              </label>
              <input
                type="text"
                required
                minLength={8}
                maxLength={40}
                value={utr}
                onChange={(e) => setUtr(e.target.value)}
                placeholder="e.g. 433619283746"
                className="w-full border border-[#ded8cd] bg-white px-3 py-2 text-xs outline-none focus:border-[#c65d32]"
              />
              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-[#c65d32] py-2.5 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-[#a64a24] disabled:opacity-50"
              >
                {submitting ? 'Submitting UTR...' : 'Submit UTR for Admin Verification'}
              </button>
            </form>

            <div className="border border-[#e6e0d5] p-4">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-bold text-[#29251f]">
                  <CreditCard className="h-4 w-4 text-[#354b37]" />
                  Razorpay Online Gateway
                </span>
                <span className="rounded bg-[#f7f4ed] px-2 py-0.5 text-[10px] font-semibold text-[#5c3d28]">
                  {paymentCapabilities?.razorpayEnabled ? 'Live / Gateway Ready' : 'Test / Manual Mode'}
                </span>
              </div>
              <p className="mt-1.5 text-[11px] text-[#77736b]">
                {paymentCapabilities?.razorpayEnabled
                  ? 'Pay instantly with Cards, Netbanking, or UPI with automatic server-side verification.'
                  : 'Razorpay API keys are not configured in .env. Use the UPI QR + UTR form above; the admin will verify and confirm your payment.'}
              </p>
              {paymentCapabilities?.razorpayEnabled && (
                <button
                  type="button"
                  onClick={handleRazorpayPay}
                  disabled={rzpLoading}
                  className="mt-3 w-full bg-[#29251f] py-2.5 text-xs font-bold text-white hover:bg-black"
                >
                  {rzpLoading ? 'Initializing Razorpay...' : `Pay ₹${order.totalAmount} with Razorpay`}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {feedback && (
        <div className="mt-4 border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
          {feedback}
        </div>
      )}
      {error && (
        <div className="mt-4 border border-red-200 bg-red-50 p-3 text-xs text-red-800">{error}</div>
      )}
    </div>
  );
}
