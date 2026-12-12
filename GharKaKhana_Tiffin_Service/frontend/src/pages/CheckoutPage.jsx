import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Tag, MapPin, Calendar, Clock, CheckCircle2, MessageCircle, AlertCircle } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useCart, getCustomizationDelta } from '../context/CartContext';
import UpiQrPaymentBox from '../components/UpiQrPaymentBox';
import OrderStatusTracker from '../components/OrderStatusTracker';

export default function CheckoutPage() {
  const { user, addresses } = useAuth();
  const { items, subtotal, clearCart } = useCart();
  const navigate = useNavigate();

  const [sectors, setSectors] = useState([]);
  const [slots, setSlots] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState('NEW');
  const [customerName, setCustomerName] = useState(user?.name || '');
  const [customerPhone, setCustomerPhone] = useState(user?.phone || '');
  const [sectorId, setSectorId] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [deliveryDate, setDeliveryDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [deliverySlotLabel, setDeliverySlotLabel] = useState('');
  const [specialInstructions, setSpecialInstructions] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('UPI_QR');

  const [couponCode, setCouponCode] = useState('');
  const [referralCode, setReferralCode] = useState('');
  const [quote, setQuote] = useState(null);
  const [quoteError, setQuoteError] = useState('');
  const [placing, setPlacing] = useState(false);
  const [orderError, setOrderError] = useState('');

  const [placedResult, setPlacedResult] = useState(null);
  const idempotencyKey = useMemo(
    () => `gkk-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`,
    []
  );

  useEffect(() => {
    if (user) {
      setCustomerName((prev) => prev || user.name);
      setCustomerPhone((prev) => prev || user.phone);
    }
  }, [user]);

  useEffect(() => {
    Promise.all([api.get('/delivery/sectors'), api.get('/delivery/slots')]).then(
      ([secRes, slotRes]) => {
        const sList = secRes.sectors || [];
        setSectors(sList);
        if (sList[0]) setSectorId(sList[0].id);

        const slList = slotRes.slots || [];
        setSlots(slList);
        if (slList[1]) setDeliverySlotLabel(slList[1].label);
        else if (slList[0]) setDeliverySlotLabel(slList[0].label);
      }
    );
  }, []);

  useEffect(() => {
    if (addresses.length > 0 && selectedAddressId === 'NEW') {
      const def = addresses.find((a) => a.isDefault) || addresses[0];
      if (def) {
        setSelectedAddressId(def.id);
        setSectorId(def.sectorId);
        setDeliveryAddress(`${def.fullAddress}${def.landmark ? `, ${def.landmark}` : ''}`);
      }
    }
  }, [addresses, selectedAddressId]);

  const handleSelectAddress = (addrId) => {
    setSelectedAddressId(addrId);
    if (addrId === 'NEW') {
      setDeliveryAddress('');
      return;
    }
    const found = addresses.find((a) => a.id === addrId);
    if (found) {
      setSectorId(found.sectorId);
      setDeliveryAddress(`${found.fullAddress}${found.landmark ? `, ${found.landmark}` : ''}`);
    }
  };

  const fetchServerQuote = async (overrideCoupon = couponCode, overrideReferral = referralCode) => {
    if (!user || items.length === 0 || !sectorId) return;
    setQuoteError('');
    try {
      const payload = {
        items: items.map((i) => ({
          menuItemId: i.menuItem.id,
          quantity: i.quantity,
          customization: i.customization || {},
        })),
        sectorId,
        couponCode: overrideCoupon.trim() || null,
        referralCode: overrideReferral.trim() || null,
      };
      const res = await api.post('/orders/quote', payload);
      setQuote(res);
    } catch (err) {
      setQuote(null);
      setQuoteError(err.message);
    }
  };

  useEffect(() => {
    fetchServerQuote('', '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, sectorId, items.length]);

  const handleApplyOffer = (e) => {
    e.preventDefault();
    fetchServerQuote(couponCode, referralCode);
  };

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    if (!user) {
      navigate('/login');
      return;
    }
    setOrderError('');
    setPlacing(true);
    try {
      const res = await api.post('/orders', {
        idempotencyKey,
        items: items.map((i) => ({
          menuItemId: i.menuItem.id,
          quantity: i.quantity,
          customization: i.customization || {},
        })),
        sectorId,
        couponCode: couponCode.trim() || null,
        referralCode: referralCode.trim() || null,
        customerName,
        customerPhone,
        deliveryAddress,
        deliveryDate,
        deliverySlotLabel,
        paymentMethod,
        specialInstructions: specialInstructions.trim() || null,
      });
      setPlacedResult(res);
      clearCart();
    } catch (err) {
      setOrderError(err.message);
    } finally {
      setPlacing(false);
    }
  };

  // Show Order Confirmation + Payment Verification Box once placed
  if (placedResult) {
    const { order, upiQrDataUrl, paymentCapabilities, whatsappNotification } = placedResult;
    return (
      <div className="bg-[#fdfbf7] py-12">
        <div className="mx-auto max-w-5xl space-y-6 px-4 sm:px-6 lg:px-8">
          <div className="border border-[#354b37]/30 bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="h-8 w-8 text-[#354b37]" />
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-widest text-[#354b37]">
                    Order Created Successfully
                  </span>
                  <h1 className="font-editorial text-3xl font-bold text-[#29251f]">
                    Order {order.orderNumber}
                  </h1>
                </div>
              </div>
              <Link
                to={`/orders/${order.id}`}
                className="bg-[#29251f] px-4 py-2.5 text-xs font-bold text-white"
              >
                Open Live Order Tracker →
              </Link>
            </div>

            {/* Honest WhatsApp Notification Status */}
            {whatsappNotification && (
              <div className="mt-5 border border-[#e6e0d5] bg-[#f7f4ed] p-4 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <MessageCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#354b37]" />
                    <div>
                      <strong className="text-[#29251f]">
                        Business WhatsApp Notification (+91 99553 03969):{' '}
                        {whatsappNotification.sentAutomatically ? 'Sent via Cloud API' : 'Manual Fallback Mode'}
                      </strong>
                      <p className="mt-0.5 text-[#6f6b62]">
                        {whatsappNotification.sentAutomatically
                          ? `Message dispatched automatically (ID: ${whatsappNotification.externalMessageId}).`
                          : whatsappNotification.notice}
                      </p>
                    </div>
                  </div>
                  {whatsappNotification.manualWhatsAppUrl && (
                    <a
                      href={whatsappNotification.manualWhatsAppUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 bg-[#25D366] px-4 py-2 text-xs font-bold text-[#0f2918]"
                    >
                      Send Order Summary on WhatsApp ↗
                    </a>
                  )}
                </div>
              </div>
            )}
          </div>

          <UpiQrPaymentBox
            order={order}
            upiQrDataUrl={upiQrDataUrl}
            paymentCapabilities={paymentCapabilities}
            onOrderUpdated={(updated) =>
              setPlacedResult((prev) => ({ ...prev, order: updated }))
            }
          />

          <div className="border border-[#e6e0d5] bg-white p-6">
            <h3 className="font-editorial mb-4 text-xl font-bold text-[#29251f]">
              Live 8-Stage Order Tracking
            </h3>
            <OrderStatusTracker currentStatus={order.status} statusHistory={order.statusHistory} />
          </div>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <h1 className="font-editorial text-3xl font-bold text-[#29251f]">Your Meal Box is Empty</h1>
        <p className="mt-2 text-sm text-[#77736b]">
          Add fresh homemade thalis, combos, or parathas before proceeding to checkout.
        </p>
        <Link
          to="/menu"
          className="mt-6 inline-block bg-[#354b37] px-6 py-3 text-xs font-bold uppercase tracking-wider text-white"
        >
          Browse Menu
        </Link>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="font-editorial text-3xl font-bold text-[#29251f]">Sign in to Place Your Order</h1>
        <p className="mt-2 text-sm text-[#77736b]">
          Please sign in or create a quick account so you can save addresses, apply coupons, and track your order live.
        </p>
        <Link
          to="/login"
          className="mt-6 inline-block bg-[#c65d32] px-6 py-3 text-xs font-bold uppercase tracking-wider text-white"
        >
          Sign In / Register
        </Link>
      </div>
    );
  }

  const activeSector = sectors.find((s) => s.id === sectorId);

  return (
    <div className="bg-[#f8f6f1] py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <h1 className="font-editorial text-4xl font-bold text-[#29251f]">
          Checkout &amp; <em className="italic text-[#c65d32]">Order Summary</em>
        </h1>

        <div className="mt-8 grid gap-8 lg:grid-cols-12">
          {/* Left: Delivery & Payment Details */}
          <form onSubmit={handlePlaceOrder} className="space-y-6 lg:col-span-7">
            {/* Address Section */}
            <div className="border border-[#e6e0d5] bg-white p-6">
              <h2 className="flex items-center gap-2 font-editorial text-xl font-bold text-[#29251f]">
                <MapPin className="h-5 w-5 text-[#c65d32]" /> 1. Delivery Address &amp; Sector
              </h2>

              {addresses.length > 0 && (
                <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                  {addresses.map((addr) => (
                    <button
                      type="button"
                      key={addr.id}
                      onClick={() => handleSelectAddress(addr.id)}
                      className={`border p-3 text-left text-xs ${
                        selectedAddressId === addr.id
                          ? 'border-[#354b37] bg-[#f3f7f3]'
                          : 'border-[#ded8cd] bg-white'
                      }`}
                    >
                      <strong className="block text-[#29251f]">{addr.label}</strong>
                      <span className="mt-0.5 block text-[#6f6b62]">{addr.fullAddress}</span>
                      <span className="mt-1 block font-semibold text-[#c65d32]">
                        {addr.sectorName}, {addr.city}
                      </span>
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => handleSelectAddress('NEW')}
                    className={`border p-3 text-left text-xs font-semibold ${
                      selectedAddressId === 'NEW'
                        ? 'border-[#354b37] bg-[#f3f7f3] text-[#354b37]'
                        : 'border-dashed border-[#ded8cd] text-[#77736b]'
                    }`}
                  >
                    + Deliver to a different address
                  </button>
                </div>
              )}

              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-bold text-[#5c3d28]">Receiver Name</label>
                  <input
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="mt-1 w-full border border-[#ded8cd] px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-[#5c3d28]">Phone Number</label>
                  <input
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    className="mt-1 w-full border border-[#ded8cd] px-3 py-2 text-xs"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-xs font-bold text-[#5c3d28]">
                    Enabled Delivery Sector (Greater Noida / Noida)
                  </label>
                  <select
                    required
                    value={sectorId}
                    onChange={(e) => setSectorId(e.target.value)}
                    className="mt-1 w-full border border-[#ded8cd] bg-white px-3 py-2 text-xs"
                  >
                    {sectors.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.city} — {s.name} (Delivery ₹{s.deliveryCharge} | Min ₹{s.minOrderAmount} | ETA {s.estimatedTime})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="text-xs font-bold text-[#5c3d28]">Full Delivery Address</label>
                  <textarea
                    required
                    rows={2}
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    placeholder="House / Flat / Hostel Room, Society or Tower name, Landmark"
                    className="mt-1 w-full border border-[#ded8cd] px-3 py-2 text-xs"
                  />
                </div>
              </div>
            </div>

            {/* Delivery Date & Time Slot */}
            <div className="border border-[#e6e0d5] bg-white p-6">
              <h2 className="flex items-center gap-2 font-editorial text-xl font-bold text-[#29251f]">
                <Clock className="h-5 w-5 text-[#c65d32]" /> 2. Delivery Date &amp; Time Slot
              </h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="flex items-center gap-1 text-xs font-bold text-[#5c3d28]">
                    <Calendar className="h-3.5 w-3.5" /> Delivery Date
                  </label>
                  <input
                    type="date"
                    required
                    min={new Date().toISOString().slice(0, 10)}
                    value={deliveryDate}
                    onChange={(e) => setDeliveryDate(e.target.value)}
                    className="mt-1 w-full border border-[#ded8cd] px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-[#5c3d28]">Delivery Time Slot</label>
                  <select
                    required
                    value={deliverySlotLabel}
                    onChange={(e) => setDeliverySlotLabel(e.target.value)}
                    className="mt-1 w-full border border-[#ded8cd] bg-white px-3 py-2 text-xs"
                  >
                    {slots.map((sl) => (
                      <option key={sl.id} value={sl.label}>
                        {sl.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="text-xs font-bold text-[#5c3d28]">Order Delivery Note (Optional)</label>
                  <input
                    value={specialInstructions}
                    onChange={(e) => setSpecialInstructions(e.target.value)}
                    placeholder="Ring bell once / Leave at hostel security gate"
                    className="mt-1 w-full border border-[#ded8cd] px-3 py-2 text-xs"
                  />
                </div>
              </div>
            </div>

            {/* Payment Method */}
            <div className="border border-[#e6e0d5] bg-white p-6">
              <h2 className="font-editorial text-xl font-bold text-[#29251f]">
                3. Select Payment Method
              </h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                {[
                  ['UPI_QR', 'UPI QR / App', 'Pay via connect@9955303969 & submit UTR'],
                  ['RAZORPAY', 'Razorpay Gateway', 'Cards / Netbanking / UPI (or Test Mode)'],
                  ['COD', 'Cash on Delivery', 'Pay cash or UPI at doorstep'],
                ].map(([val, title, sub]) => (
                  <button
                    type="button"
                    key={val}
                    onClick={() => setPaymentMethod(val)}
                    className={`border p-3.5 text-left transition ${
                      paymentMethod === val
                        ? 'border-[#354b37] bg-[#f3f7f3]'
                        : 'border-[#ded8cd] bg-white'
                    }`}
                  >
                    <strong className="block text-xs text-[#29251f]">{title}</strong>
                    <span className="mt-1 block text-[11px] text-[#77736b]">{sub}</span>
                  </button>
                ))}
              </div>
            </div>

            {orderError && (
              <div className="flex items-center gap-2 border border-red-200 bg-red-50 p-4 text-xs text-red-800">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {orderError}
              </div>
            )}

            <button
              type="submit"
              disabled={placing || Boolean(quoteError)}
              className="w-full bg-[#354b37] py-4 text-xs font-bold uppercase tracking-widest text-white transition hover:bg-[#253627] disabled:opacity-50"
            >
              {placing
                ? 'Placing Your Order...'
                : `Confirm & Place Order — ₹${quote?.totalAmount ?? subtotal}`}
            </button>
          </form>

          {/* Right: Complete Order Summary + Coupon Box */}
          <div className="space-y-5 lg:col-span-5">
            <div className="sticky top-24 border border-[#e6e0d5] bg-white p-6">
              <h2 className="font-editorial border-b border-[#eee9e0] pb-3 text-xl font-bold text-[#29251f]">
                Complete Order Summary
              </h2>

              <div className="mt-4 space-y-3 border-b border-[#eee9e0] pb-4">
                {items.map((entry) => {
                  const unit =
                    entry.menuItem.price +
                    (entry.menuItem.customizable ? getCustomizationDelta(entry.customization) : 0);
                  return (
                    <div key={entry.lineId} className="flex justify-between text-xs">
                      <div>
                        <strong className="text-[#29251f]">
                          {entry.menuItem.name} × {entry.quantity}
                        </strong>
                        {entry.customization?.spiceLevel && (
                          <span className="block text-[10px] text-[#8a847a]">
                            {entry.customization.spiceLevel}
                            {entry.customization.extraRice ? ' • Extra Rice' : ''}
                            {entry.customization.extraSabzi ? ' • Extra Sabzi' : ''}
                          </span>
                        )}
                      </div>
                      <span className="font-semibold">₹{unit * entry.quantity}</span>
                    </div>
                  );
                })}
              </div>

              {/* Coupon & Referral Form */}
              <form onSubmit={handleApplyOffer} className="mt-4 space-y-2.5 border-b border-[#eee9e0] pb-4">
                <label className="flex items-center gap-1.5 text-xs font-bold text-[#5c3d28]">
                  <Tag className="h-3.5 w-3.5 text-[#c65d32]" /> Apply Coupon or Referral Code
                </label>
                <div className="flex gap-2">
                  <input
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                    placeholder="Coupon (e.g. WELCOME15, GHAR50)"
                    className="flex-1 border border-[#ded8cd] px-3 py-2 text-xs uppercase"
                  />
                  <button
                    type="submit"
                    className="bg-[#29251f] px-4 py-2 text-xs font-bold text-white"
                  >
                    Apply
                  </button>
                </div>
                <input
                  value={referralCode}
                  onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
                  placeholder="Optional Friend Referral Code (₹30 off 1st order)"
                  className="w-full border border-[#ded8cd] px-3 py-2 text-xs uppercase"
                />
                {quote?.appliedCoupon && (
                  <p className="text-xs font-semibold text-[#354b37]">
                    ✓ Coupon {quote.appliedCoupon} applied (-₹{quote.discountAmount})
                  </p>
                )}
                {quote?.appliedReferral && (
                  <p className="text-xs font-semibold text-[#354b37]">
                    ✓ Referral {quote.appliedReferral} applied (-₹{quote.discountAmount})
                  </p>
                )}
                {quoteError && (
                  <p className="text-xs font-semibold text-red-700">{quoteError}</p>
                )}
              </form>

              <div className="mt-4 space-y-2 text-xs">
                <div className="flex justify-between text-[#6f6b62]">
                  <span>Items &amp; Customizations</span>
                  <span>
                    ₹{quote ? quote.subtotal + quote.customizationTotal : subtotal}
                  </span>
                </div>
                <div className="flex justify-between text-[#6f6b62]">
                  <span>
                    Delivery ({activeSector ? activeSector.name : 'Select sector'})
                  </span>
                  <span>₹{quote ? quote.deliveryCharge : activeSector?.deliveryCharge || 0}</span>
                </div>
                {quote?.discountAmount > 0 && (
                  <div className="flex justify-between font-semibold text-[#354b37]">
                    <span>Discount</span>
                    <span>-₹{quote.discountAmount}</span>
                  </div>
                )}
                <div className="flex justify-between border-t border-[#eee9e0] pt-3 font-editorial text-xl font-bold text-[#29251f]">
                  <span>Final Payable</span>
                  <span>₹{quote ? quote.totalAmount : subtotal + (activeSector?.deliveryCharge || 0)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
