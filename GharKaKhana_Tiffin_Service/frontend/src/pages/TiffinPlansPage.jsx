import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Calendar, CheckCircle2, Clock, Sparkles, QrCode, ExternalLink } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function TiffinPlansPage() {
  const [plans, setPlans] = useState([]);
  const [sectors, setSectors] = useState([]);
  const [slots, setSlots] = useState([]);
  const [frequencyFilter, setFrequencyFilter] = useState('ALL');
  const [mealFilter, setMealFilter] = useState('ALL');
  const [selectedPlan, setSelectedPlan] = useState(null);

  const [startDate, setStartDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [deliveryTimeSlot, setDeliveryTimeSlot] = useState('');
  const [mealPreference, setMealPreference] = useState('Regular Home-style');
  const [dietaryNotes, setDietaryNotes] = useState('');
  const [sectorId, setSectorId] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [durationMultiplier, setDurationMultiplier] = useState(1);
  const [paymentMethod, setPaymentMethod] = useState('UPI_QR');
  const [transactionRef, setTransactionRef] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [createdResult, setCreatedResult] = useState(null);

  const [searchParams] = useSearchParams();
  const { user, addresses } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    Promise.all([
      api.get('/subscriptions/plans'),
      api.get('/delivery/sectors'),
      api.get('/delivery/slots'),
    ]).then(([planRes, secRes, slotRes]) => {
      const pList = planRes.plans || [];
      setPlans(pList);
      const slug = searchParams.get('plan');
      const matched = pList.find((p) => p.slug === slug) || pList.find((p) => p.isFeatured) || pList[0];
      if (matched) setSelectedPlan(matched);

      const sList = secRes.sectors || [];
      setSectors(sList);
      if (sList[0]) setSectorId(sList[0].id);

      const slList = slotRes.slots || [];
      setSlots(slList);
      if (slList[1]) setDeliveryTimeSlot(slList[1].label);
      else if (slList[0]) setDeliveryTimeSlot(slList[0].label);
    });
  }, [searchParams]);

  useEffect(() => {
    if (addresses.length > 0 && !deliveryAddress) {
      const def = addresses.find((a) => a.isDefault) || addresses[0];
      if (def) {
        setDeliveryAddress(def.fullAddress);
        setSectorId(def.sectorId);
      }
    }
  }, [addresses, deliveryAddress]);

  const filteredPlans = plans.filter((p) => {
    if (frequencyFilter !== 'ALL' && p.frequency !== frequencyFilter) return false;
    if (mealFilter !== 'ALL' && p.mealType !== mealFilter) return false;
    return true;
  });

  const handleSubscribe = async (e) => {
    e.preventDefault();
    if (!user) {
      navigate('/login');
      return;
    }
    if (!selectedPlan) return;

    setError('');
    setSubmitting(true);
    try {
      const res = await api.post('/subscriptions', {
        planId: selectedPlan.id,
        startDate,
        deliveryTimeSlot,
        mealPreference,
        dietaryNotes: dietaryNotes.trim() || null,
        sectorId,
        deliveryAddress,
        durationMultiplier: Number(durationMultiplier),
        paymentMethod,
        transactionRef: transactionRef.trim() || null,
      });
      setCreatedResult(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-[#fdfbf7] py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="border-b border-[#e6e0d5] pb-8">
          <span className="text-[10px] font-bold uppercase tracking-[2.4px] text-[#c65d32]">
            TIFFIN SUBSCRIPTIONS
          </span>
          <h1 className="font-editorial mt-2 text-4xl font-bold text-[#29251f] sm:text-5xl">
            Daily, Weekly &amp; <em className="italic text-[#c65d32]">Monthly Plans</em>
          </h1>
          <p className="mt-3 max-w-2xl text-sm text-[#77736b]">
            Choose Lunch, Dinner, or Lunch + Dinner tiffins across Noida &amp; Greater Noida. Pause, resume, or cancel anytime directly from your account dashboard.
          </p>
        </div>

        {/* Filters */}
        <div className="mt-6 flex flex-wrap gap-6">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-[#5c3d28]">Frequency:</span>
            {['ALL', 'DAILY', 'WEEKLY', 'MONTHLY'].map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFrequencyFilter(f)}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold ${
                  frequencyFilter === f
                    ? 'border-[#354b37] bg-[#354b37] text-white'
                    : 'border-[#ded8cd] bg-white text-[#55514a]'
                }`}
              >
                {f === 'ALL' ? 'All Frequencies' : f}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-[#5c3d28]">Meal Slot:</span>
            {[
              ['ALL', 'All Meals'],
              ['LUNCH', 'Lunch Only'],
              ['DINNER', 'Dinner Only'],
              ['LUNCH_DINNER', 'Lunch + Dinner'],
            ].map(([val, lbl]) => (
              <button
                key={val}
                type="button"
                onClick={() => setMealFilter(val)}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold ${
                  mealFilter === val
                    ? 'border-[#c65d32] bg-[#c65d32] text-white'
                    : 'border-[#ded8cd] bg-white text-[#55514a]'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-8 grid gap-8 lg:grid-cols-12">
          {/* Plans Grid */}
          <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
            {filteredPlans.map((plan) => {
              const isSelected = selectedPlan?.id === plan.id;
              let features = [];
              try {
                features = JSON.parse(plan.featuresJson || '[]');
              } catch {
                features = [];
              }
              return (
                <div
                  key={plan.id}
                  onClick={() => setSelectedPlan(plan)}
                  className={`cursor-pointer border p-5 transition ${
                    isSelected
                      ? 'border-[#354b37] bg-[#f3f7f3] ring-2 ring-[#354b37]/20'
                      : 'border-[#e6e0d5] bg-white hover:border-[#c65d32]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-[#c65d32]">
                      {plan.frequency} • {plan.mealType.replace('_', ' + ')}
                    </span>
                    {plan.isFeatured && (
                      <span className="inline-flex items-center gap-1 rounded bg-[#f1c477] px-2 py-0.5 text-[9px] font-bold text-[#29251f]">
                        <Sparkles className="h-3 w-3" /> POPULAR
                      </span>
                    )}
                  </div>
                  <h3 className="font-editorial mt-2 text-xl font-bold text-[#29251f]">{plan.name}</h3>
                  <p className="mt-1 text-xs text-[#77736b]">{plan.description}</p>
                  <ul className="mt-3 space-y-1 text-[11px] text-[#55514a]">
                    {features.map((f) => (
                      <li key={f} className="flex items-center gap-1.5">
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#354b37]" />
                        {f}
                      </li>
                    ))}
                  </ul>
                  <div className="mt-4 flex items-baseline justify-between border-t border-[#eee9e0] pt-3">
                    <strong className="font-editorial text-2xl text-[#29251f]">₹{plan.price}</strong>
                    <span className="text-[11px] text-[#77736b]">{plan.durationDays} days</span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Subscription Builder Form */}
          <div className="lg:col-span-5">
            {createdResult ? (
              <div className="border border-[#354b37] bg-white p-6">
                <span className="text-[10px] font-bold uppercase tracking-widest text-[#354b37]">
                  Subscription Created
                </span>
                <h3 className="font-editorial mt-1 text-2xl font-bold text-[#29251f]">
                  {createdResult.subscription.planName}
                </h3>
                <p className="mt-1 text-xs text-[#77736b]">
                  ID: <strong>{createdResult.subscription.subscriptionNumber}</strong> •{' '}
                  {createdResult.subscription.startDate} to {createdResult.subscription.endDate}
                </p>
                <p className="mt-2 text-xs font-semibold text-[#c65d32]">
                  Total Payable: ₹{createdResult.subscription.totalPrice} ({createdResult.subscription.paymentStatus})
                </p>

                {createdResult.upiQrDataUrl && (
                  <div className="mt-4 border border-[#e6e0d5] bg-[#f7f4ed] p-4 text-center">
                    <div className="flex items-center justify-center gap-1.5 text-xs font-bold text-[#354b37]">
                      <QrCode className="h-4 w-4" /> Scan UPI QR (connect@9955303969)
                    </div>
                    <img
                      src={createdResult.upiQrDataUrl}
                      alt="Subscription UPI QR"
                      className="mx-auto mt-3 h-40 w-40 border border-[#ded8cd] bg-white p-2"
                    />
                    <a
                      href={createdResult.upiLink}
                      className="mt-3 inline-flex items-center gap-1.5 bg-[#354b37] px-4 py-2 text-xs font-bold text-white"
                    >
                      Open UPI App <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                )}

                <div className="mt-5 flex gap-3">
                  <button
                    type="button"
                    onClick={() => navigate('/account')}
                    className="flex-1 bg-[#29251f] py-3 text-xs font-bold text-white"
                  >
                    Manage in My Account
                  </button>
                  <button
                    type="button"
                    onClick={() => setCreatedResult(null)}
                    className="border border-[#ded8cd] px-4 py-3 text-xs font-semibold"
                  >
                    New Plan
                  </button>
                </div>
              </div>
            ) : (
              <form
                onSubmit={handleSubscribe}
                className="sticky top-24 space-y-4 border border-[#e6e0d5] bg-white p-6"
              >
                <div className="border-b border-[#eee9e0] pb-3">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-[#c65d32]">
                    Configure Subscription
                  </span>
                  <h2 className="font-editorial text-2xl font-bold text-[#29251f]">
                    {selectedPlan ? selectedPlan.name : 'Select a plan'}
                  </h2>
                </div>

                {selectedPlan && (
                  <>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="flex items-center gap-1 text-xs font-bold text-[#5c3d28]">
                          <Calendar className="h-3.5 w-3.5" /> Start Date
                        </label>
                        <input
                          type="date"
                          required
                          min={new Date().toISOString().slice(0, 10)}
                          value={startDate}
                          onChange={(e) => setStartDate(e.target.value)}
                          className="mt-1.5 w-full border border-[#ded8cd] px-3 py-2 text-xs"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-bold text-[#5c3d28]">
                          Duration Cycles
                        </label>
                        <select
                          value={durationMultiplier}
                          onChange={(e) => setDurationMultiplier(Number(e.target.value))}
                          className="mt-1.5 w-full border border-[#ded8cd] bg-white px-3 py-2 text-xs"
                        >
                          <option value={1}>1x ({selectedPlan.durationDays} days)</option>
                          <option value={2}>2x ({selectedPlan.durationDays * 2} days)</option>
                          <option value={3}>3x ({selectedPlan.durationDays * 3} days)</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="flex items-center gap-1 text-xs font-bold text-[#5c3d28]">
                        <Clock className="h-3.5 w-3.5" /> Delivery Time Slot
                      </label>
                      <select
                        value={deliveryTimeSlot}
                        onChange={(e) => setDeliveryTimeSlot(e.target.value)}
                        className="mt-1.5 w-full border border-[#ded8cd] bg-white px-3 py-2 text-xs"
                      >
                        {slots.map((slot) => (
                          <option key={slot.id} value={slot.label}>
                            {slot.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="text-xs font-bold text-[#5c3d28]">Meal Preference</label>
                      <select
                        value={mealPreference}
                        onChange={(e) => setMealPreference(e.target.value)}
                        className="mt-1.5 w-full border border-[#ded8cd] bg-white px-3 py-2 text-xs"
                      >
                        <option>Regular Home-style</option>
                        <option>Less Oil &amp; Light</option>
                        <option>Jain (No Onion, No Garlic)</option>
                        <option>Extra Protein (Paneer / Sprouts focus)</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-xs font-bold text-[#5c3d28]">
                        Serviceable Sector (Admin-Enabled)
                      </label>
                      <select
                        required
                        value={sectorId}
                        onChange={(e) => setSectorId(e.target.value)}
                        className="mt-1.5 w-full border border-[#ded8cd] bg-white px-3 py-2 text-xs"
                      >
                        {sectors.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.city} — {s.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="text-xs font-bold text-[#5c3d28]">Delivery Address</label>
                      <textarea
                        rows={2}
                        required
                        value={deliveryAddress}
                        onChange={(e) => setDeliveryAddress(e.target.value)}
                        placeholder="Flat / Hostel Room / Office Tower & Landmark"
                        className="mt-1.5 w-full border border-[#ded8cd] px-3 py-2 text-xs"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-bold text-[#5c3d28]">Dietary Notes (Optional)</label>
                      <input
                        type="text"
                        value={dietaryNotes}
                        onChange={(e) => setDietaryNotes(e.target.value)}
                        placeholder="E.g. No brinjal, 5 rotis instead of rice"
                        className="mt-1.5 w-full border border-[#ded8cd] px-3 py-2 text-xs"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-xs font-bold text-[#5c3d28]">Payment Mode</label>
                        <select
                          value={paymentMethod}
                          onChange={(e) => setPaymentMethod(e.target.value)}
                          className="mt-1.5 w-full border border-[#ded8cd] bg-white px-3 py-2 text-xs"
                        >
                          <option value="UPI_QR">UPI QR (connect@9955303969)</option>
                          <option value="COD">Pay on First Delivery</option>
                        </select>
                      </div>
                      {paymentMethod === 'UPI_QR' && (
                        <div>
                          <label className="text-xs font-bold text-[#5c3d28]">UTR (If already paid)</label>
                          <input
                            type="text"
                            value={transactionRef}
                            onChange={(e) => setTransactionRef(e.target.value)}
                            placeholder="Optional UTR"
                            className="mt-1.5 w-full border border-[#ded8cd] px-3 py-2 text-xs"
                          />
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between border-t border-[#eee9e0] pt-4">
                      <div>
                        <span className="block text-[11px] text-[#77736b]">
                          {selectedPlan.durationDays * durationMultiplier} Days Total
                        </span>
                        <strong className="font-editorial text-2xl text-[#29251f]">
                          ₹{selectedPlan.price * durationMultiplier}
                        </strong>
                      </div>
                      <button
                        type="submit"
                        disabled={submitting}
                        className="bg-[#354b37] px-6 py-3 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#253627] disabled:opacity-50"
                      >
                        {user
                          ? submitting
                            ? 'Creating...'
                            : 'Start Subscription'
                          : 'Sign In to Subscribe'}
                      </button>
                    </div>
                  </>
                )}

                {error && (
                  <div className="border border-red-200 bg-red-50 p-3 text-xs text-red-800">{error}</div>
                )}
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
