import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Package,
  CalendarClock,
  MapPin,
  Heart,
  User,
  RotateCcw,
  LogOut,
  Trash2,
  Gift,
  Star,
} from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

export default function AccountPage() {
  const { user, addresses, logout, refreshMe } = useAuth();
  const { replaceWithRepeatItems, addItem } = useCart();
  const navigate = useNavigate();

  const [tab, setTab] = useState('orders');
  const [orders, setOrders] = useState([]);
  const [subscriptions, setSubscriptions] = useState([]);
  const [favourites, setFavourites] = useState([]);
  const [sectors, setSectors] = useState([]);

  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    dietaryPreference: user?.dietaryPreference || 'Regular Home-style',
  });
  const [addrForm, setAddrForm] = useState({
    label: 'Home',
    fullAddress: '',
    landmark: '',
    sectorId: '',
    pincode: '',
    isDefault: true,
  });
  const [reviewForm, setReviewForm] = useState({ rating: 5, comment: '' });
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const loadAccountData = async () => {
    try {
      const [ordRes, subRes, favRes, secRes] = await Promise.all([
        api.get('/orders'),
        api.get('/subscriptions/my'),
        api.get('/menu/favourites'),
        api.get('/delivery/sectors'),
      ]);
      setOrders(ordRes.orders || []);
      setSubscriptions(subRes.subscriptions || []);
      setFavourites(favRes.items || []);
      const sList = secRes.sectors || [];
      setSectors(sList);
      if (sList[0] && !addrForm.sectorId) {
        setAddrForm((prev) => ({ ...prev, sectorId: sList[0].id }));
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadAccountData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleRepeatOrder = async (orderId) => {
    setError('');
    try {
      const res = await api.post(`/orders/${orderId}/repeat`, {});
      if (res.cartItems.length === 0) {
        setError('Items from this order are currently unavailable.');
        return;
      }
      replaceWithRepeatItems(res.cartItems);
      if (res.unavailableItems?.length) {
        setNotice(`Added available items. Unavailable: ${res.unavailableItems.join(', ')}`);
      }
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSubRequest = async (subId, action) => {
    setError('');
    setNotice('');
    try {
      const res = await api.post(`/subscriptions/${subId}/request`, { action });
      setSubscriptions((prev) =>
        prev.map((s) => (s.id === subId ? res.subscription : s))
      );
      setNotice('Your subscription request has been sent to our kitchen team.');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSaveAddress = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/auth/addresses', addrForm);
      await refreshMe();
      setAddrForm((prev) => ({ ...prev, fullAddress: '', landmark: '', pincode: '' }));
      setNotice('Delivery address saved.');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteAddress = async (id) => {
    try {
      await api.delete(`/auth/addresses/${id}`);
      await refreshMe();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.put('/auth/profile', profileForm);
      await refreshMe();
      setNotice('Profile updated successfully.');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/menu/reviews', reviewForm);
      setReviewForm({ rating: 5, comment: '' });
      setNotice('Thank you! Your review is now live on Ghar Ka Khana.');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleRemoveFavourite = async (menuItemId) => {
    await api.post(`/menu/favourites/${menuItemId}`, {});
    setFavourites((prev) => prev.filter((f) => f.id !== menuItemId));
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <div className="bg-[#f8f6f1] py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#e6e0d5] pb-6">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-[2.4px] text-[#c65d32]">
              CUSTOMER ACCOUNT
            </span>
            <h1 className="font-editorial mt-1 text-3xl font-bold text-[#29251f] sm:text-4xl">
              Namaste, {user?.name}
            </h1>
            <p className="mt-1 text-xs text-[#77736b]">
              {user?.email} • {user?.phone} • Referral Code:{' '}
              <strong className="text-[#354b37]">{user?.referralCode}</strong> ({user?.rewardPoints || 0} pts)
            </p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-2 border border-[#ded8cd] bg-white px-4 py-2.5 text-xs font-bold text-[#29251f] hover:border-red-400 hover:text-red-700"
          >
            <LogOut className="h-4 w-4" /> Sign Out
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="mt-6 flex flex-wrap gap-2">
          {[
            ['orders', 'Order History', Package],
            ['subscriptions', 'Tiffin Subscriptions', CalendarClock],
            ['addresses', 'Saved Addresses', MapPin],
            ['favourites', 'Favourite Meals', Heart],
            ['profile', 'Profile & Rewards', User],
          ].map(([key, label, Icon]) => (
            <button
              type="button"
              key={key}
              onClick={() => {
                setTab(key);
                setNotice('');
                setError('');
              }}
              className={`inline-flex items-center gap-2 border px-4 py-2.5 text-xs font-bold transition ${
                tab === key
                  ? 'border-[#354b37] bg-[#354b37] text-white'
                  : 'border-[#ded8cd] bg-white text-[#55514a] hover:border-[#354b37]'
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          ))}
        </div>

        {notice && (
          <div className="mt-5 border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
            {notice}
          </div>
        )}
        {error && (
          <div className="mt-5 border border-red-200 bg-red-50 p-3 text-xs text-red-800">{error}</div>
        )}

        {/* TAB 1: ORDERS */}
        {tab === 'orders' && (
          <div className="mt-6 space-y-4">
            {orders.length === 0 ? (
              <div className="border border-[#e6e0d5] bg-white p-10 text-center">
                <p className="font-editorial text-xl text-[#29251f]">No orders placed yet</p>
                <Link
                  to="/menu"
                  className="mt-4 inline-block bg-[#354b37] px-5 py-2.5 text-xs font-bold text-white"
                >
                  Order Your First Meal
                </Link>
              </div>
            ) : (
              orders.map((order) => (
                <div key={order.id} className="border border-[#e6e0d5] bg-white p-6">
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#f2ede4] pb-4">
                    <div>
                      <span className="font-editorial text-lg font-bold text-[#29251f]">
                        {order.orderNumber}
                      </span>
                      <span className="ml-3 text-xs text-[#77736b]">
                        {new Date(order.createdAt).toLocaleString()}
                      </span>
                      <div className="mt-1 text-xs text-[#6f6b62]">
                        {order.sectorName}, {order.city} • {order.deliveryDate} ({order.deliverySlotLabel})
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-[#f7f4ed] px-3 py-1 text-xs font-bold text-[#354b37]">
                        {order.status}
                      </span>
                      <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-900">
                        Pay: {order.paymentStatus}
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
                    <div className="text-xs text-[#55514a]">
                      {order.items.map((i) => `${i.itemName} × ${i.quantity}`).join(', ')}
                      <div className="mt-1 font-bold text-[#29251f]">
                        Total: ₹{order.totalAmount} ({order.paymentMethod})
                      </div>
                    </div>
                    <div className="flex gap-2.5">
                      <button
                        type="button"
                        onClick={() => handleRepeatOrder(order.id)}
                        className="inline-flex items-center gap-1.5 border border-[#c65d32] px-3.5 py-2 text-xs font-bold text-[#c65d32] hover:bg-[#c65d32] hover:text-white"
                      >
                        <RotateCcw className="h-3.5 w-3.5" /> Repeat Order
                      </button>
                      <Link
                        to={`/orders/${order.id}`}
                        className="bg-[#354b37] px-4 py-2 text-xs font-bold text-white"
                      >
                        Track &amp; Pay
                      </Link>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* TAB 2: SUBSCRIPTIONS */}
        {tab === 'subscriptions' && (
          <div className="mt-6 space-y-4">
            <div className="flex justify-end">
              <Link
                to="/tiffin-plans"
                className="bg-[#c65d32] px-4 py-2.5 text-xs font-bold text-white"
              >
                + New Tiffin Subscription
              </Link>
            </div>
            {subscriptions.length === 0 ? (
              <div className="border border-[#e6e0d5] bg-white p-10 text-center text-sm text-[#77736b]">
                You have no active tiffin subscriptions yet.
              </div>
            ) : (
              subscriptions.map((sub) => (
                <div key={sub.id} className="border border-[#e6e0d5] bg-white p-6">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-widest text-[#c65d32]">
                        {sub.subscriptionNumber} • {sub.frequency}
                      </span>
                      <h3 className="font-editorial text-xl font-bold text-[#29251f]">
                        {sub.planName}
                      </h3>
                      <p className="mt-1 text-xs text-[#6f6b62]">
                        {sub.startDate} to {sub.endDate} ({sub.durationDays} days) • {sub.deliveryTimeSlot}
                      </p>
                      <p className="mt-1 text-xs text-[#6f6b62]">
                        Preference: {sub.mealPreference} • {sub.deliveryAddress} ({sub.sectorName})
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="inline-block rounded-full bg-[#354b37] px-3 py-1 text-xs font-bold text-white">
                        {sub.status}
                      </span>
                      <div className="mt-1.5 text-xs font-bold text-[#29251f]">
                        ₹{sub.totalPrice} ({sub.paymentStatus})
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2 border-t border-[#f2ede4] pt-4">
                    {sub.status === 'ACTIVE' && (
                      <button
                        type="button"
                        onClick={() => handleSubRequest(sub.id, 'PAUSE_REQUEST')}
                        className="border border-amber-600 px-3.5 py-1.5 text-xs font-bold text-amber-800 hover:bg-amber-50"
                      >
                        Request Pause
                      </button>
                    )}
                    {sub.status === 'PAUSED' && (
                      <button
                        type="button"
                        onClick={() => handleSubRequest(sub.id, 'RESUME_REQUEST')}
                        className="border border-emerald-700 px-3.5 py-1.5 text-xs font-bold text-emerald-800 hover:bg-emerald-50"
                      >
                        Request Resume
                      </button>
                    )}
                    {!['CANCELLED', 'CANCEL_REQUESTED', 'COMPLETED'].includes(sub.status) && (
                      <button
                        type="button"
                        onClick={() => handleSubRequest(sub.id, 'CANCEL_REQUEST')}
                        className="border border-red-300 px-3.5 py-1.5 text-xs font-bold text-red-700 hover:bg-red-50"
                      >
                        Request Cancellation
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* TAB 3: ADDRESSES */}
        {tab === 'addresses' && (
          <div className="mt-6 grid gap-6 lg:grid-cols-12">
            <div className="space-y-3 lg:col-span-7">
              {addresses.map((addr) => (
                <div
                  key={addr.id}
                  className="flex items-start justify-between border border-[#e6e0d5] bg-white p-4"
                >
                  <div className="text-xs">
                    <div className="flex items-center gap-2">
                      <strong className="text-sm text-[#29251f]">{addr.label}</strong>
                      {addr.isDefault && (
                        <span className="rounded bg-[#f1c477] px-2 py-0.5 text-[10px] font-bold">
                          DEFAULT
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-[#55514a]">{addr.fullAddress}</p>
                    {addr.landmark && <p className="text-[#77736b]">Landmark: {addr.landmark}</p>}
                    <p className="mt-1 font-semibold text-[#354b37]">
                      {addr.sectorName}, {addr.city}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteAddress(addr.id)}
                    className="text-[#8a847a] hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>

            <form
              onSubmit={handleSaveAddress}
              className="space-y-3 border border-[#e6e0d5] bg-white p-6 lg:col-span-5"
            >
              <h3 className="font-editorial text-xl font-bold text-[#29251f]">Add New Address</h3>
              <div>
                <label className="text-xs font-bold text-[#5c3d28]">Label</label>
                <select
                  value={addrForm.label}
                  onChange={(e) => setAddrForm({ ...addrForm, label: e.target.value })}
                  className="mt-1 w-full border border-[#ded8cd] bg-white px-3 py-2 text-xs"
                >
                  <option>Home</option>
                  <option>Hostel / PG</option>
                  <option>Office</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-bold text-[#5c3d28]">Enabled Sector</label>
                <select
                  required
                  value={addrForm.sectorId}
                  onChange={(e) => setAddrForm({ ...addrForm, sectorId: e.target.value })}
                  className="mt-1 w-full border border-[#ded8cd] bg-white px-3 py-2 text-xs"
                >
                  {sectors.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.city} — {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-bold text-[#5c3d28]">Full Address</label>
                <textarea
                  required
                  rows={2}
                  value={addrForm.fullAddress}
                  onChange={(e) => setAddrForm({ ...addrForm, fullAddress: e.target.value })}
                  placeholder="House / Flat / Room No., Tower"
                  className="mt-1 w-full border border-[#ded8cd] px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-[#5c3d28]">Landmark (Optional)</label>
                <input
                  value={addrForm.landmark}
                  onChange={(e) => setAddrForm({ ...addrForm, landmark: e.target.value })}
                  className="mt-1 w-full border border-[#ded8cd] px-3 py-2 text-xs"
                />
              </div>
              <button
                type="submit"
                className="w-full bg-[#354b37] py-3 text-xs font-bold uppercase tracking-wider text-white"
              >
                Save Delivery Address
              </button>
            </form>
          </div>
        )}

        {/* TAB 4: FAVOURITES */}
        {tab === 'favourites' && (
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {favourites.length === 0 ? (
              <div className="col-span-full border border-[#e6e0d5] bg-white p-10 text-center text-sm text-[#77736b]">
                No favourite meals saved yet. Tap the heart icon on any dish in our menu!
              </div>
            ) : (
              favourites.map((item) => (
                <div key={item.id} className="border border-[#e6e0d5] bg-white p-4">
                  <img src={item.imageUrl} alt={item.name} className="h-40 w-full object-cover" />
                  <h4 className="font-editorial mt-3 text-lg font-bold">{item.name}</h4>
                  <p className="text-xs text-[#77736b]">₹{item.price}</p>
                  <div className="mt-3 flex gap-2">
                    <button
                      type="button"
                      onClick={() => addItem(item, 1, {})}
                      className="flex-1 bg-[#354b37] py-2 text-xs font-bold text-white"
                    >
                      Add to Box
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveFavourite(item.id)}
                      className="border border-[#ded8cd] px-3 py-2 text-xs text-red-700"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* TAB 5: PROFILE, REFERRALS & REVIEW */}
        {tab === 'profile' && (
          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <form
              onSubmit={handleUpdateProfile}
              className="space-y-4 border border-[#e6e0d5] bg-white p-6"
            >
              <h3 className="font-editorial text-xl font-bold text-[#29251f]">Profile Settings</h3>
              <div>
                <label className="text-xs font-bold text-[#5c3d28]">Full Name</label>
                <input
                  required
                  value={profileForm.name}
                  onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                  className="mt-1 w-full border border-[#ded8cd] px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-[#5c3d28]">Phone Number</label>
                <input
                  required
                  value={profileForm.phone}
                  onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                  className="mt-1 w-full border border-[#ded8cd] px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-[#5c3d28]">Default Meal Preference</label>
                <select
                  value={profileForm.dietaryPreference}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, dietaryPreference: e.target.value })
                  }
                  className="mt-1 w-full border border-[#ded8cd] bg-white px-3 py-2 text-xs"
                >
                  <option>Regular Home-style</option>
                  <option>Less Oil &amp; Light</option>
                  <option>Jain (No Onion, No Garlic)</option>
                </select>
              </div>
              <button
                type="submit"
                className="bg-[#354b37] px-6 py-3 text-xs font-bold uppercase tracking-wider text-white"
              >
                Update Profile
              </button>
            </form>

            <div className="space-y-6">
              <div className="border border-[#e6e0d5] bg-[#f7f4ed] p-6">
                <h3 className="flex items-center gap-2 font-editorial text-xl font-bold text-[#29251f]">
                  <Gift className="h-5 w-5 text-[#c65d32]" /> Refer &amp; Earn Homemade Rewards
                </h3>
                <p className="mt-2 text-xs text-[#6f6b62]">
                  Share your code <strong className="text-[#29251f]">{user?.referralCode}</strong> with friends in Noida &amp; Greater Noida. They get ₹30 off their first order, and you earn 50 reward points!
                </p>
                <div className="mt-3 inline-block border border-[#dca954] bg-white px-4 py-2 text-sm font-extrabold tracking-widest text-[#354b37]">
                  {user?.referralCode}
                </div>
              </div>

              <form
                onSubmit={handleSubmitReview}
                className="space-y-3 border border-[#e6e0d5] bg-white p-6"
              >
                <h3 className="flex items-center gap-2 font-editorial text-xl font-bold text-[#29251f]">
                  <Star className="h-5 w-5 text-[#e09f3e]" /> Leave a Customer Review
                </h3>
                <div>
                  <label className="text-xs font-bold text-[#5c3d28]">Rating</label>
                  <select
                    value={reviewForm.rating}
                    onChange={(e) => setReviewForm({ ...reviewForm, rating: Number(e.target.value) })}
                    className="mt-1 w-full border border-[#ded8cd] bg-white px-3 py-2 text-xs"
                  >
                    <option value={5}>5 Stars — Tastes Just Like Home</option>
                    <option value={4}>4 Stars — Very Good</option>
                    <option value={3}>3 Stars — Good</option>
                    <option value={2}>2 Stars — Needs Improvement</option>
                    <option value={1}>1 Star — Poor</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-[#5c3d28]">Your Review</label>
                  <textarea
                    required
                    minLength={5}
                    rows={3}
                    value={reviewForm.comment}
                    onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
                    placeholder="Share your experience with our food & delivery..."
                    className="mt-1 w-full border border-[#ded8cd] px-3 py-2 text-xs"
                  />
                </div>
                <button
                  type="submit"
                  className="bg-[#c65d32] px-5 py-2.5 text-xs font-bold text-white"
                >
                  Publish Review
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
