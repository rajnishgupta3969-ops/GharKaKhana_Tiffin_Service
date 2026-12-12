import { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  ClipboardList,
  UtensilsCrossed,
  Users,
  IndianRupee,
  Truck,
  BarChart3,
  Tag,
  Search,
  CheckCircle2,
  XCircle,
  Upload,
  Plus,
  LogOut,
  Phone,
  MessageCircle,
  ChefHat,
  MapPin,
  Settings,
  Star,
  Trash2,
  Edit2,
  Sliders,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import InteractiveKitchenMap from '../components/InteractiveKitchenMap';

const ORDER_STATUSES = [
  'Order Received',
  'Payment Pending',
  'Payment Confirmed',
  'Food Preparation',
  'Ready for Dispatch',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
];

export default function AdminDashboardPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [section, setSection] = useState('overview');
  const [overview, setOverview] = useState(null);
  const [orders, setOrders] = useState([]);
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('ALL');

  const [menuData, setMenuData] = useState({ categories: [], items: [] });
  const [customers, setCustomers] = useState([]);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [subscriptions, setSubscriptions] = useState([]);
  const [paymentsData, setPaymentsData] = useState({ orders: [], refunds: [] });
  const [paymentFilter, setPaymentFilter] = useState('ALL');
  const [sectors, setSectors] = useState([]);
  const [slots, setSlots] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [notifData, setNotifData] = useState({ logs: [], enquiries: [] });
  const [analytics, setAnalytics] = useState(null);

  // Workers (Home Cooks & Kitchen Ladies) & Website Control Settings
  const [workers, setWorkers] = useState([]);
  const [websiteSettings, setWebsiteSettings] = useState(null);
  const [workerSearch, setWorkerSearch] = useState('');
  const [editingWorker, setEditingWorker] = useState(null);
  const [newWorker, setNewWorker] = useState({
    name: '',
    role: 'Home Chef / Cook',
    phone: '',
    whatsapp: '',
    address: '',
    locality: '',
    city: 'Greater Noida',
    latitude: 28.4744,
    longitude: 77.5040,
    specialty: 'North Indian Home Thali & Phulka',
    experienceYrs: 5,
    dailyCapacity: 35,
    shift: 'Morning & Evening',
    isAvailable: true,
    rating: 4.9,
    bio: '',
    photoUrl: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=400&q=80',
  });

  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  // Menu form state
  const [newItem, setNewItem] = useState({
    categoryId: '',
    name: '',
    description: '',
    price: 129,
    imageUrl: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=900&q=80',
    isVeg: true,
    isAvailable: true,
    isTodaysSpecial: false,
    isBestseller: false,
    isFeatured: false,
    customizable: true,
  });
  const [uploadingImg, setUploadingImg] = useState(false);

  // New Sector form
  const [newSector, setNewSector] = useState({
    city: 'Greater Noida',
    name: '',
    deliveryCharge: 20,
    minOrderAmount: 99,
    estimatedTime: '35-45 mins',
    isEnabled: false,
    defaultPersonnelName: '',
    defaultPersonnelPhone: '',
  });

  // New Coupon form
  const [newCoupon, setNewCoupon] = useState({
    code: '',
    title: '',
    description: '',
    offerType: 'COUPON',
    discountType: 'FLAT',
    discountValue: 40,
    minOrderAmount: 199,
    validUntil: '2027-12-31',
  });

  // Refund modal inline state
  const [refundDraft, setRefundDraft] = useState({ orderId: null, amount: '', reason: '', referenceId: '' });

  const loadAll = async () => {
    try {
      const [ov, ord, mn, cust, subs, pay, sec, sl, cp, nt, an, wrk, stg] = await Promise.all([
        api.get('/admin/overview'),
        api.get('/admin/orders'),
        api.get('/admin/menu'),
        api.get('/admin/customers'),
        api.get('/admin/subscriptions'),
        api.get('/admin/payments'),
        api.get('/admin/delivery/sectors'),
        api.get('/admin/delivery/slots'),
        api.get('/admin/coupons'),
        api.get('/admin/notifications'),
        api.get('/admin/analytics'),
        api.get('/admin/workers'),
        api.get('/admin/settings'),
      ]);
      setOverview(ov);
      setOrders(ord.orders || []);
      setMenuData(mn);
      if (mn.categories?.[0] && !newItem.categoryId) {
        setNewItem((prev) => ({ ...prev, categoryId: mn.categories[0].id }));
      }
      setCustomers(cust.customers || []);
      setSubscriptions(subs.subscriptions || []);
      setPaymentsData(pay);
      setSectors(sec.sectors || []);
      setSlots(sl.slots || []);
      setCoupons(cp.coupons || []);
      setNotifData(nt);
      setAnalytics(an);
      setWorkers(wrk.workers || []);
      setWebsiteSettings(stg.setting || null);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const flash = (msg) => {
    setError('');
    setNotice(msg);
    setTimeout(() => setNotice(''), 4000);
  };

  // Order Actions
  const updateOrderStatus = async (orderId, status) => {
    try {
      await api.patch(`/admin/orders/${orderId}/status`, { status });
      flash(`Order updated to ${status}`);
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const assignOrderDelivery = async (orderId, deliveryPersonnelName, deliveryPersonnelPhone, deliveryStatus) => {
    try {
      await api.patch(`/admin/orders/${orderId}/delivery`, {
        deliveryPersonnelName,
        deliveryPersonnelPhone,
        deliveryStatus,
      });
      flash('Delivery personnel & status updated.');
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const verifyPayment = async (orderId, action) => {
    try {
      await api.post(`/admin/payments/${orderId}/verify`, { action });
      flash(action === 'CONFIRM' ? 'Payment confirmed & order updated!' : 'Payment marked as Failed.');
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleRecordRefund = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/admin/payments/${refundDraft.orderId}/refund`, {
        amount: Number(refundDraft.amount),
        reason: refundDraft.reason,
        referenceId: refundDraft.referenceId || null,
      });
      setRefundDraft({ orderId: null, amount: '', reason: '', referenceId: '' });
      flash('Refund recorded successfully.');
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  // Menu Actions
  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImg(true);
    try {
      const fd = new FormData();
      fd.append('image', file);
      const res = await api.post('/admin/upload', fd);
      setNewItem((prev) => ({ ...prev, imageUrl: res.imageUrl }));
      flash('Food image uploaded!');
    } catch (err) {
      setError(err.message);
    } finally {
      setUploadingImg(false);
    }
  };

  const handleAddMenuItem = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/menu/items', { ...newItem, price: Number(newItem.price) });
      setNewItem((prev) => ({ ...prev, name: '', description: '' }));
      flash('New menu item added.');
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const toggleMenuField = async (item, field) => {
    try {
      await api.put(`/admin/menu/items/${item.id}`, { [field]: !item[field] });
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const updateMenuPrice = async (item, price) => {
    const num = Number(price);
    if (!num || num <= 0) return;
    try {
      await api.put(`/admin/menu/items/${item.id}`, { price: num });
      flash(`Updated price for ${item.name}`);
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  // Sector Actions
  const handleAddSector = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/delivery/sectors', {
        ...newSector,
        deliveryCharge: Number(newSector.deliveryCharge),
        minOrderAmount: Number(newSector.minOrderAmount),
      });
      setNewSector((prev) => ({ ...prev, name: '' }));
      flash('Delivery sector added.');
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const updateSector = async (sectorId, patch) => {
    try {
      await api.put(`/admin/delivery/sectors/${sectorId}`, patch);
      flash('Delivery sector updated.');
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const toggleSlot = async (slot) => {
    try {
      await api.patch(`/admin/delivery/slots/${slot.id}`, { isActive: !slot.isActive });
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const updateSubscription = async (subId, patch) => {
    try {
      await api.patch(`/admin/subscriptions/${subId}`, patch);
      flash('Subscription updated.');
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleAddCoupon = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/coupons', {
        ...newCoupon,
        discountValue: Number(newCoupon.discountValue),
        minOrderAmount: Number(newCoupon.minOrderAmount),
      });
      setNewCoupon((prev) => ({ ...prev, code: '', title: '', description: '' }));
      flash('Offer coupon created.');
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  // Kitchen Worker Actions
  const handleAddWorker = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/workers', {
        ...newWorker,
        experienceYrs: Number(newWorker.experienceYrs),
        dailyCapacity: Number(newWorker.dailyCapacity),
        rating: Number(newWorker.rating),
        latitude: newWorker.latitude ? Number(newWorker.latitude) : null,
        longitude: newWorker.longitude ? Number(newWorker.longitude) : null,
      });
      flash(`Worker "${newWorker.name}" added successfully.`);
      setNewWorker({
        name: '',
        role: 'Home Chef / Cook',
        phone: '',
        whatsapp: '',
        address: '',
        locality: '',
        city: 'Greater Noida',
        latitude: 28.4744,
        longitude: 77.5040,
        specialty: 'North Indian Home Thali & Phulka',
        experienceYrs: 5,
        dailyCapacity: 35,
        shift: 'Morning & Evening',
        isAvailable: true,
        rating: 4.9,
        bio: '',
        photoUrl: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=400&q=80',
      });
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const updateWorker = async (workerId, patch) => {
    try {
      await api.put(`/admin/workers/${workerId}`, patch);
      flash('Cook / Worker profile updated.');
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const deleteWorker = async (workerId) => {
    if (!window.confirm('Are you sure you want to remove this cook/worker profile?')) return;
    try {
      await api.delete(`/admin/workers/${workerId}`);
      flash('Cook profile removed.');
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  // Website Control Settings Actions
  const handleSaveWebsiteSettings = async (e) => {
    e.preventDefault();
    if (!websiteSettings) return;
    try {
      await api.put('/admin/settings', {
        kitchenName: websiteSettings.kitchenName,
        kitchenAddress: websiteSettings.kitchenAddress,
        kitchenCity: websiteSettings.kitchenCity,
        kitchenLat: Number(websiteSettings.kitchenLat),
        kitchenLng: Number(websiteSettings.kitchenLng),
        kitchenStatus: websiteSettings.kitchenStatus,
        bannerNotice: websiteSettings.bannerNotice,
        isBannerActive: Boolean(websiteSettings.isBannerActive),
        minDeliveryTime: websiteSettings.minDeliveryTime,
        emergencyNotice: websiteSettings.emergencyNotice || null,
      });
      flash('Overall website and kitchen controls updated successfully!');
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const filteredOrders = orders.filter((o) => {
    if (orderStatusFilter !== 'ALL' && o.status !== orderStatusFilter) return false;
    if (orderSearch.trim()) {
      const q = orderSearch.trim().toLowerCase();
      return (
        o.orderNumber.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerPhone.includes(q) ||
        o.sectorName.toLowerCase().includes(q) ||
        (o.transactionRef || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  const filteredPaymentOrders = (paymentsData.orders || []).filter((o) =>
    paymentFilter === 'ALL' ? true : o.paymentStatus === paymentFilter
  );

  const navItems = [
    ['overview', 'Overview', LayoutDashboard],
    ['orders', 'Order Management', ClipboardList],
    ['menu', 'Menu Management', UtensilsCrossed],
    ['workers', 'Cooks & Workers (खाना बनाने वाले)', ChefHat],
    ['customers', 'Customers & Plans', Users],
    ['payments', 'Payments & Refunds', IndianRupee],
    ['delivery', 'Delivery & Map Coverage', Truck],
    ['settings', 'Website & Kitchen Control', Settings],
    ['offers', 'Offers & WhatsApp', Tag],
    ['analytics', 'Reports & Analytics', BarChart3],
  ];

  return (
    <div className="min-h-screen bg-[#f5f2eb]">
      {/* Top Bar */}
      <div className="border-b border-[#e6e0d5] bg-[#273a2b] px-6 py-4 text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-[2.4px] text-[#f1c477]">
              GHAR KA KHANA • ADMIN CONTROL CENTER
            </span>
            <h1 className="font-editorial text-2xl font-bold">Business Operations Dashboard</h1>
          </div>
          <div className="flex items-center gap-4 text-xs">
            <span className="text-[#dce4d9]">Signed in as {user?.email}</span>
            <button
              type="button"
              onClick={async () => {
                await logout();
                navigate('/');
              }}
              className="inline-flex items-center gap-1.5 border border-white/25 px-3 py-1.5 font-semibold hover:bg-white/10"
            >
              <LogOut className="h-3.5 w-3.5" /> Logout
            </button>
          </div>
        </div>
      </div>

      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-8 sm:px-6 lg:grid-cols-12 lg:px-8">
        {/* Sidebar */}
        <aside className="space-y-1.5 lg:col-span-3">
          {navItems.map(([key, label, Icon]) => (
            <button
              key={key}
              type="button"
              onClick={() => setSection(key)}
              className={`flex w-full items-center gap-3 border px-4 py-3 text-left text-xs font-bold transition ${
                section === key
                  ? 'border-[#354b37] bg-[#354b37] text-white'
                  : 'border-[#e6e0d5] bg-white text-[#29251f] hover:border-[#c65d32]'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {label}
            </button>
          ))}
        </aside>

        {/* Main Panel */}
        <main className="space-y-6 lg:col-span-9">
          {notice && (
            <div className="border border-emerald-200 bg-emerald-50 p-3 text-xs font-semibold text-emerald-900">
              {notice}
            </div>
          )}
          {error && (
            <div className="border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-800">
              {error}
            </div>
          )}

          {/* 1. OVERVIEW */}
          {section === 'overview' && overview && (
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {[
                  ['Total Orders', overview.stats.totalOrders, `Today: ${overview.stats.todaysOrders}`],
                  ['Confirmed Revenue', `₹${overview.stats.totalRevenue}`, `Orders ₹${overview.stats.orderRevenue} • Subs ₹${overview.stats.subscriptionRevenue}`],
                  ['Pending Payments', overview.stats.pendingPaymentsCount, `₹${overview.stats.pendingPaymentsAmount} awaiting verification`],
                  ['Active Subscriptions', overview.stats.activeSubscriptions, `${overview.stats.pauseCancelRequests} pause/cancel requests`],
                  ['Registered Customers', overview.stats.totalCustomers, `+${overview.stats.newCustomersThisWeek} in last 7 days`],
                  ['New Enquiries', overview.stats.openEnquiries, 'WhatsApp & contact leads'],
                ].map(([title, val, sub]) => (
                  <div key={title} className="border border-[#e6e0d5] bg-white p-5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#8a847a]">
                      {title}
                    </span>
                    <div className="font-editorial mt-2 text-3xl font-bold text-[#29251f]">{val}</div>
                    <div className="mt-1 text-[11px] text-[#77736b]">{sub}</div>
                  </div>
                ))}
              </div>

              <div className="border border-[#e6e0d5] bg-white p-6">
                <h2 className="font-editorial text-xl font-bold text-[#29251f]">Recent Orders</h2>
                {overview.recentOrders.length === 0 ? (
                  <p className="mt-3 text-xs text-[#77736b]">
                    No customer orders placed yet. Orders placed on the storefront will appear here in real time.
                  </p>
                ) : (
                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-[#e6e0d5] text-[#8a847a]">
                        <tr>
                          <th className="py-2">Order</th>
                          <th>Customer</th>
                          <th>Sector</th>
                          <th>Amount</th>
                          <th>Payment</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#f2ede4]">
                        {overview.recentOrders.map((o) => (
                          <tr key={o.id}>
                            <td className="py-2.5 font-bold">{o.orderNumber}</td>
                            <td>{o.customerName}</td>
                            <td>{o.sectorName}</td>
                            <td>₹{o.totalAmount}</td>
                            <td>{o.paymentStatus}</td>
                            <td>{o.status}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 2. ORDER MANAGEMENT */}
          {section === 'orders' && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-3 border border-[#e6e0d5] bg-white p-4">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#8a847a]" />
                  <input
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    placeholder="Search Order ID, phone, customer, UTR..."
                    className="w-full border border-[#ded8cd] py-2 pl-9 pr-3 text-xs"
                  />
                </div>
                <select
                  value={orderStatusFilter}
                  onChange={(e) => setOrderStatusFilter(e.target.value)}
                  className="border border-[#ded8cd] bg-white px-3 py-2 text-xs"
                >
                  <option value="ALL">All 8 Statuses</option>
                  {ORDER_STATUSES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>

              {filteredOrders.length === 0 ? (
                <div className="border border-[#e6e0d5] bg-white p-10 text-center text-xs text-[#77736b]">
                  No orders found matching this filter.
                </div>
              ) : (
                filteredOrders.map((o) => (
                  <div key={o.id} className="border border-[#e6e0d5] bg-white p-5 space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#f2ede4] pb-3">
                      <div className="text-xs">
                        <strong className="font-editorial text-lg text-[#29251f]">{o.orderNumber}</strong>
                        <span className="ml-2 text-[#77736b]">
                          {new Date(o.createdAt).toLocaleString()}
                        </span>
                        <p className="mt-1 font-semibold">
                          {o.customerName} • {o.customerPhone} • {o.customerEmail}
                        </p>
                        <p className="text-[#6f6b62]">
                          {o.deliveryAddress} ({o.sectorName}, {o.city}) — {o.deliveryDate} | {o.deliverySlotLabel}
                        </p>
                      </div>
                      <div className="text-right text-xs">
                        <div className="font-editorial text-xl font-bold">₹{o.totalAmount}</div>
                        <div className="mt-0.5 font-semibold text-[#c65d32]">
                          {o.paymentMethod} • {o.paymentStatus}
                        </div>
                        {o.transactionRef && (
                          <div className="text-[11px] text-[#354b37]">UTR: {o.transactionRef}</div>
                        )}
                      </div>
                    </div>

                    <div className="text-xs text-[#55514a]">
                      <strong>Items:</strong>{' '}
                      {o.items.map((i) => `${i.itemName} × ${i.quantity} (₹${i.lineTotal})`).join(', ')}
                    </div>

                    <div className="flex flex-wrap items-center gap-3 border-t border-[#f2ede4] pt-3">
                      <div className="flex items-center gap-2 text-xs">
                        <label className="font-bold">Order Status:</label>
                        <select
                          value={o.status}
                          onChange={(e) => updateOrderStatus(o.id, e.target.value)}
                          className="border border-[#ded8cd] bg-white px-2.5 py-1.5 text-xs font-semibold"
                        >
                          {ORDER_STATUSES.map((st) => (
                            <option key={st} value={st}>{st}</option>
                          ))}
                        </select>
                      </div>

                      {o.paymentStatus !== 'PAID' && o.status !== 'Cancelled' && (
                        <button
                          type="button"
                          onClick={() => verifyPayment(o.id, 'CONFIRM')}
                          className="inline-flex items-center gap-1 bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" /> Confirm Payment
                        </button>
                      )}

                      {o.status !== 'Cancelled' && o.status !== 'Delivered' && (
                        <button
                          type="button"
                          onClick={() => updateOrderStatus(o.id, 'Cancelled')}
                          className="inline-flex items-center gap-1 border border-red-300 px-3 py-1.5 text-xs font-bold text-red-700"
                        >
                          <XCircle className="h-3.5 w-3.5" /> Reject / Cancel
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          const name = window.prompt('Delivery Personnel Name:', o.deliveryPersonnelName || 'Ramesh Kumar');
                          if (!name) return;
                          const phone = window.prompt('Delivery Personnel Phone:', o.deliveryPersonnelPhone || '9810011223');
                          if (!phone) return;
                          assignOrderDelivery(o.id, name, phone, 'ASSIGNED');
                        }}
                        className="border border-[#354b37] px-3 py-1.5 text-xs font-bold text-[#354b37]"
                      >
                        {o.deliveryPersonnelName ? `Rider: ${o.deliveryPersonnelName}` : 'Assign Rider'}
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* 3. MENU MANAGEMENT */}
          {section === 'menu' && (
            <div className="space-y-6">
              <form onSubmit={handleAddMenuItem} className="border border-[#e6e0d5] bg-white p-6 space-y-4">
                <h2 className="font-editorial text-xl font-bold text-[#29251f]">Add New Food Item</h2>
                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <label className="text-xs font-bold">Category</label>
                    <select
                      value={newItem.categoryId}
                      onChange={(e) => setNewItem({ ...newItem, categoryId: e.target.value })}
                      className="mt-1 w-full border border-[#ded8cd] bg-white px-3 py-2 text-xs"
                    >
                      {menuData.categories.map((c) => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-bold">Dish Name</label>
                    <input
                      required
                      value={newItem.name}
                      onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
                      placeholder="e.g. Ghar Ki Dal Tadka Thali"
                      className="mt-1 w-full border border-[#ded8cd] px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold">Price (₹)</label>
                    <input
                      type="number"
                      required
                      min={10}
                      value={newItem.price}
                      onChange={(e) => setNewItem({ ...newItem, price: e.target.value })}
                      className="mt-1 w-full border border-[#ded8cd] px-3 py-2 text-xs"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-xs font-bold">Description</label>
                  <textarea
                    required
                    rows={2}
                    value={newItem.description}
                    onChange={(e) => setNewItem({ ...newItem, description: e.target.value })}
                    className="mt-1 w-full border border-[#ded8cd] px-3 py-2 text-xs"
                  />
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="text-xs font-bold">Image URL or Upload</label>
                    <input
                      required
                      value={newItem.imageUrl}
                      onChange={(e) => setNewItem({ ...newItem, imageUrl: e.target.value })}
                      className="mt-1 w-full border border-[#ded8cd] px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold">Upload Dish Photo</label>
                    <label className="mt-1 flex cursor-pointer items-center justify-center gap-2 border border-dashed border-[#354b37] bg-[#f7f4ed] px-3 py-2 text-xs font-semibold text-[#354b37]">
                      <Upload className="h-4 w-4" />
                      {uploadingImg ? 'Uploading...' : 'Choose JPG/PNG/WebP'}
                      <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
                    </label>
                  </div>
                </div>
                <div className="flex flex-wrap gap-4 text-xs">
                  {[
                    ['isTodaysSpecial', "Today's Special"],
                    ['isBestseller', 'Bestseller'],
                    ['isFeatured', 'Featured on Home'],
                    ['customizable', 'Allow Customization'],
                  ].map(([k, lbl]) => (
                    <label key={k} className="flex items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={newItem[k]}
                        onChange={(e) => setNewItem({ ...newItem, [k]: e.target.checked })}
                      />
                      {lbl}
                    </label>
                  ))}
                </div>
                <button type="submit" className="inline-flex items-center gap-1.5 bg-[#354b37] px-5 py-2.5 text-xs font-bold text-white">
                  <Plus className="h-4 w-4" /> Add Menu Item
                </button>
              </form>

              <div className="border border-[#e6e0d5] bg-white p-6">
                <h2 className="font-editorial text-xl font-bold text-[#29251f]">
                  Manage Menu ({menuData.items.length} dishes)
                </h2>
                <div className="mt-4 divide-y divide-[#f2ede4]">
                  {menuData.items.map((item) => (
                    <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs">
                      <div className="flex items-center gap-3">
                        <img src={item.imageUrl} alt={item.name} className="h-12 w-12 object-cover" />
                        <div>
                          <strong className="text-sm text-[#29251f]">{item.name}</strong>
                          <div className="text-[#77736b]">{item.category?.name}</div>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          type="number"
                          defaultValue={item.price}
                          onBlur={(e) => {
                            if (Number(e.target.value) !== item.price) updateMenuPrice(item, e.target.value);
                          }}
                          className="w-20 border border-[#ded8cd] px-2 py-1 text-xs font-bold"
                          title="Edit price & click outside to save"
                        />
                        <button
                          type="button"
                          onClick={() => toggleMenuField(item, 'isAvailable')}
                          className={`px-2.5 py-1 font-bold ${
                            item.isAvailable ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'
                          }`}
                        >
                          {item.isAvailable ? 'Available' : 'Disabled'}
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleMenuField(item, 'isTodaysSpecial')}
                          className={`border px-2.5 py-1 font-semibold ${
                            item.isTodaysSpecial ? 'border-[#354b37] bg-[#354b37] text-white' : 'border-[#ded8cd]'
                          }`}
                        >
                          Today&apos;s Special
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleMenuField(item, 'isBestseller')}
                          className={`border px-2.5 py-1 font-semibold ${
                            item.isBestseller ? 'border-[#c65d32] bg-[#c65d32] text-white' : 'border-[#ded8cd]'
                          }`}
                        >
                          Bestseller
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* WORKERS & COOKS MANAGEMENT (खाना बनाने वाले / Local Home Chefs) */}
          {section === 'workers' && (
            <div className="space-y-6">
              {/* Live Interactive Map showing cook coverage */}
              <InteractiveKitchenMap
                workers={workers}
                kitchenSettings={websiteSettings}
                selectedLocality={workerSearch}
                onSelectLocality={(loc) => setWorkerSearch(loc)}
              />

              {/* Add New Worker / Cook Form */}
              <form onSubmit={handleAddWorker} className="border border-[#e6e0d5] bg-white p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="grid h-8 w-8 place-items-center rounded bg-[#c65d32] text-white">
                      <ChefHat className="h-4 w-4" />
                    </div>
                    <div>
                      <h2 className="font-editorial text-xl font-bold text-[#29251f]">
                        Register Kitchen Worker / Home Chef (खाना बनाने वाली माता जी / रसोइया)
                      </h2>
                      <p className="text-xs text-[#77736b]">
                        Manage local home cooks, their locality, specialties, and real-time availability.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-3 text-xs">
                  <div>
                    <label className="font-bold">Full Name</label>
                    <input
                      required
                      value={newWorker.name}
                      onChange={(e) => setNewWorker({ ...newWorker, name: e.target.value })}
                      placeholder="e.g. Sunita Devi (Mata Ji)"
                      className="mt-1 w-full border border-[#ded8cd] px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="font-bold">Role / Designation</label>
                    <input
                      required
                      value={newWorker.role}
                      onChange={(e) => setNewWorker({ ...newWorker, role: e.target.value })}
                      placeholder="e.g. Head Home Chef / Thali Specialist"
                      className="mt-1 w-full border border-[#ded8cd] px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="font-bold">Phone (Calling)</label>
                    <input
                      required
                      value={newWorker.phone}
                      onChange={(e) => setNewWorker({ ...newWorker, phone: e.target.value })}
                      placeholder="10-digit mobile number"
                      className="mt-1 w-full border border-[#ded8cd] px-3 py-2"
                    />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-3 text-xs">
                  <div>
                    <label className="font-bold">WhatsApp Number</label>
                    <input
                      value={newWorker.whatsapp}
                      onChange={(e) => setNewWorker({ ...newWorker, whatsapp: e.target.value })}
                      placeholder="e.g. 919876543210"
                      className="mt-1 w-full border border-[#ded8cd] px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="font-bold">Locality / Sector (Available Nearby)</label>
                    <input
                      required
                      value={newWorker.locality}
                      onChange={(e) => setNewWorker({ ...newWorker, locality: e.target.value })}
                      placeholder="e.g. Alpha 1, Beta 2, Sector 62"
                      className="mt-1 w-full border border-[#ded8cd] px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="font-bold">City</label>
                    <select
                      value={newWorker.city}
                      onChange={(e) => setNewWorker({ ...newWorker, city: e.target.value })}
                      className="mt-1 w-full border border-[#ded8cd] bg-white px-3 py-2"
                    >
                      <option>Greater Noida</option>
                      <option>Noida</option>
                    </select>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-4 text-xs">
                  <div>
                    <label className="font-bold">Specialty Dish</label>
                    <input
                      required
                      value={newWorker.specialty}
                      onChange={(e) => setNewWorker({ ...newWorker, specialty: e.target.value })}
                      placeholder="e.g. Desi Dal Tadka & Phulka"
                      className="mt-1 w-full border border-[#ded8cd] px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="font-bold">Experience (Years)</label>
                    <input
                      type="number"
                      value={newWorker.experienceYrs}
                      onChange={(e) => setNewWorker({ ...newWorker, experienceYrs: e.target.value })}
                      className="mt-1 w-full border border-[#ded8cd] px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="font-bold">Daily Tiffin Capacity</label>
                    <input
                      type="number"
                      value={newWorker.dailyCapacity}
                      onChange={(e) => setNewWorker({ ...newWorker, dailyCapacity: e.target.value })}
                      className="mt-1 w-full border border-[#ded8cd] px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="font-bold">Rating (Out of 5.0)</label>
                    <input
                      type="number"
                      step="0.1"
                      value={newWorker.rating}
                      onChange={(e) => setNewWorker({ ...newWorker, rating: e.target.value })}
                      className="mt-1 w-full border border-[#ded8cd] px-3 py-2"
                    />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-3 text-xs">
                  <div>
                    <label className="font-bold">Shift Schedule</label>
                    <select
                      value={newWorker.shift}
                      onChange={(e) => setNewWorker({ ...newWorker, shift: e.target.value })}
                      className="mt-1 w-full border border-[#ded8cd] bg-white px-3 py-2"
                    >
                      <option>Morning &amp; Evening</option>
                      <option>Morning Lunch Only</option>
                      <option>Evening Dinner Only</option>
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="font-bold">Full Kitchen / House Address</label>
                    <input
                      required
                      value={newWorker.address}
                      onChange={(e) => setNewWorker({ ...newWorker, address: e.target.value })}
                      placeholder="House number, pocket/block, landmark"
                      className="mt-1 w-full border border-[#ded8cd] px-3 py-2"
                    />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2 text-xs">
                  <div>
                    <label className="font-bold">Photo URL</label>
                    <input
                      value={newWorker.photoUrl}
                      onChange={(e) => setNewWorker({ ...newWorker, photoUrl: e.target.value })}
                      placeholder="https://..."
                      className="mt-1 w-full border border-[#ded8cd] px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="font-bold">Short Bio / Cook Intro</label>
                    <input
                      value={newWorker.bio}
                      onChange={(e) => setNewWorker({ ...newWorker, bio: e.target.value })}
                      placeholder="e.g. 15+ years experience in homely North Indian meals..."
                      className="mt-1 w-full border border-[#ded8cd] px-3 py-2"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-[#f2ede4] pt-4">
                  <label className="flex items-center gap-2 text-xs font-semibold">
                    <input
                      type="checkbox"
                      checked={newWorker.isAvailable}
                      onChange={(e) => setNewWorker({ ...newWorker, isAvailable: e.target.checked })}
                    />
                    Available for cooking today (Active Status)
                  </label>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 bg-[#354b37] px-6 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#253627]"
                  >
                    <Plus className="h-4 w-4" /> Save &amp; Add Cook
                  </button>
                </div>
              </form>

              {/* Workers List with Search & Quick Controls */}
              <div className="border border-[#e6e0d5] bg-white p-6">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#f2ede4] pb-4">
                  <div>
                    <h3 className="font-editorial text-xl font-bold text-[#29251f]">
                      Registered Home Chefs &amp; Workers ({workers.length})
                    </h3>
                    <p className="text-xs text-[#77736b]">
                      Locality based kitchen staff roster with live toggle and direct WhatsApp/Phone call links.
                    </p>
                  </div>
                  <div className="relative">
                    <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-[#8a847a]" />
                    <input
                      value={workerSearch}
                      onChange={(e) => setWorkerSearch(e.target.value)}
                      placeholder="Search by cook, locality, dish..."
                      className="border border-[#ded8cd] py-1.5 pl-8 pr-3 text-xs outline-none"
                    />
                  </div>
                </div>

                <div className="mt-4 divide-y divide-[#f2ede4]">
                  {workers
                    .filter((w) => {
                      if (!workerSearch.trim()) return true;
                      const q = workerSearch.toLowerCase();
                      return (
                        w.name.toLowerCase().includes(q) ||
                        w.locality.toLowerCase().includes(q) ||
                        w.city.toLowerCase().includes(q) ||
                        w.specialty.toLowerCase().includes(q)
                      );
                    })
                    .map((w) => (
                      <div key={w.id} className="flex flex-wrap items-center justify-between gap-4 py-4 text-xs">
                        <div className="flex items-center gap-3">
                          {w.photoUrl ? (
                            <img
                              src={w.photoUrl}
                              alt={w.name}
                              className="h-14 w-14 rounded-full object-cover ring-2 ring-[#c65d32]"
                            />
                          ) : (
                            <div className="grid h-14 w-14 place-items-center rounded-full bg-[#f7f4ed] text-[#c65d32]">
                              <ChefHat className="h-6 w-6" />
                            </div>
                          )}
                          <div>
                            <div className="flex items-center gap-2">
                              <strong className="text-sm text-[#29251f]">{w.name}</strong>
                              <span className="flex items-center gap-0.5 rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                                <Star className="h-3 w-3 fill-amber-400 text-amber-400" /> {w.rating}
                              </span>
                              <span
                                className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                                  w.isAvailable ? 'bg-emerald-100 text-emerald-800' : 'bg-stone-200 text-stone-700'
                                }`}
                              >
                                {w.isAvailable ? 'AVAILABLE (ON DUTY)' : 'OFF DUTY'}
                              </span>
                            </div>
                            <div className="mt-1 text-[#666157]">
                              <strong>Role:</strong> {w.role} • <strong>Locality:</strong>{' '}
                              <span className="font-semibold text-[#c65d32]">{w.locality}</span> ({w.city})
                            </div>
                            <div className="text-[11px] text-[#77736b]">
                              Specialty: {w.specialty} • Capacity: {w.dailyCapacity} boxes/day • Shift: {w.shift}
                            </div>
                            {w.address && (
                              <div className="text-[10px] text-[#918b80]">Address: {w.address}</div>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => updateWorker(w.id, { isAvailable: !w.isAvailable })}
                            className={`px-3 py-1.5 font-bold ${
                              w.isAvailable ? 'bg-emerald-700 text-white' : 'bg-stone-200 text-stone-700'
                            }`}
                          >
                            {w.isAvailable ? 'Available (ON)' : 'Set Off-Duty'}
                          </button>

                          <a
                            href={`tel:${w.phone}`}
                            className="inline-flex items-center gap-1 border border-[#ded8cd] px-2.5 py-1.5 font-semibold text-[#29251f] hover:bg-stone-50"
                          >
                            <Phone className="h-3.5 w-3.5" /> Call
                          </a>

                          <a
                            href={`https://wa.me/${(w.whatsapp || `91${w.phone}`).replace(/[^0-9]/g, '')}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 rounded bg-[#25D366] px-2.5 py-1.5 font-bold text-black hover:bg-[#20ba59]"
                          >
                            <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
                          </a>

                          <button
                            type="button"
                            onClick={() => deleteWorker(w.id)}
                            className="border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                            title="Delete profile"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            </div>
          )}

          {/* WEBSITE & KITCHEN CONTROL SETTINGS */}
          {section === 'settings' && websiteSettings && (
            <div className="space-y-6">
              <form onSubmit={handleSaveWebsiteSettings} className="border border-[#e6e0d5] bg-white p-6 space-y-5">
                <div className="flex items-center justify-between border-b border-[#f2ede4] pb-4">
                  <div>
                    <h2 className="font-editorial text-2xl font-bold text-[#29251f]">
                      Overall Website &amp; Kitchen Control Center
                    </h2>
                    <p className="mt-1 text-xs text-[#77736b]">
                      Full command over website live status, broadcast announcements, central kitchen location, and delivery promises.
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-bold ${
                      websiteSettings.kitchenStatus === 'OPEN'
                        ? 'bg-emerald-100 text-emerald-800'
                        : websiteSettings.kitchenStatus === 'BUSY'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-red-100 text-red-800'
                    }`}
                  >
                    Kitchen Status: {websiteSettings.kitchenStatus}
                  </span>
                </div>

                <div className="grid gap-4 sm:grid-cols-3 text-xs">
                  <div>
                    <label className="font-bold">Live Kitchen Operations Status</label>
                    <select
                      value={websiteSettings.kitchenStatus}
                      onChange={(e) =>
                        setWebsiteSettings({ ...websiteSettings, kitchenStatus: e.target.value })
                      }
                      className="mt-1 w-full border border-[#ded8cd] bg-white px-3 py-2 font-bold"
                    >
                      <option value="OPEN">🟢 OPEN (Accepting Orders)</option>
                      <option value="BUSY">🟡 BUSY (High Order Volume)</option>
                      <option value="CLOSED">🔴 CLOSED (Temporarily Paused)</option>
                    </select>
                  </div>

                  <div>
                    <label className="font-bold">Standard Delivery ETA Promise</label>
                    <input
                      value={websiteSettings.minDeliveryTime}
                      onChange={(e) =>
                        setWebsiteSettings({ ...websiteSettings, minDeliveryTime: e.target.value })
                      }
                      placeholder="e.g. 30-40 mins"
                      className="mt-1 w-full border border-[#ded8cd] px-3 py-2"
                    />
                  </div>

                  <div>
                    <label className="font-bold">Central Kitchen Hub Name</label>
                    <input
                      value={websiteSettings.kitchenName}
                      onChange={(e) =>
                        setWebsiteSettings({ ...websiteSettings, kitchenName: e.target.value })
                      }
                      placeholder="e.g. Ghar Ka Khana Central Hub"
                      className="mt-1 w-full border border-[#ded8cd] px-3 py-2"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-3 text-xs">
                  <div className="sm:col-span-2">
                    <label className="font-bold">Central Kitchen Physical Address</label>
                    <input
                      value={websiteSettings.kitchenAddress}
                      onChange={(e) =>
                        setWebsiteSettings({ ...websiteSettings, kitchenAddress: e.target.value })
                      }
                      placeholder="Full street address in Greater Noida / Noida"
                      className="mt-1 w-full border border-[#ded8cd] px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="font-bold">Hub City</label>
                    <input
                      value={websiteSettings.kitchenCity}
                      onChange={(e) =>
                        setWebsiteSettings({ ...websiteSettings, kitchenCity: e.target.value })
                      }
                      className="mt-1 w-full border border-[#ded8cd] px-3 py-2"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 text-xs">
                  <div>
                    <label className="font-bold">Latitude (For Map GPS Pin)</label>
                    <input
                      type="number"
                      step="0.0001"
                      value={websiteSettings.kitchenLat}
                      onChange={(e) =>
                        setWebsiteSettings({ ...websiteSettings, kitchenLat: parseFloat(e.target.value) || 28.4744 })
                      }
                      className="mt-1 w-full border border-[#ded8cd] px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="font-bold">Longitude (For Map GPS Pin)</label>
                    <input
                      type="number"
                      step="0.0001"
                      value={websiteSettings.kitchenLng}
                      onChange={(e) =>
                        setWebsiteSettings({ ...websiteSettings, kitchenLng: parseFloat(e.target.value) || 77.5040 })
                      }
                      className="mt-1 w-full border border-[#ded8cd] px-3 py-2"
                    />
                  </div>
                </div>

                {/* Announcement Banner */}
                <div className="border border-[#eee9e0] bg-[#faf8f5] p-4 text-xs">
                  <div className="flex items-center justify-between">
                    <label className="font-bold text-[#29251f]">Top Website Announcement Banner</label>
                    <label className="flex items-center gap-1.5 font-semibold text-[#354b37]">
                      <input
                        type="checkbox"
                        checked={websiteSettings.isBannerActive}
                        onChange={(e) =>
                          setWebsiteSettings({ ...websiteSettings, isBannerActive: e.target.checked })
                        }
                      />
                      Show Banner on Website
                    </label>
                  </div>
                  <input
                    value={websiteSettings.bannerNotice}
                    onChange={(e) =>
                      setWebsiteSettings({ ...websiteSettings, bannerNotice: e.target.value })
                    }
                    placeholder="Notice shown on top of the storefront (e.g. Fresh lunch orders open until 11:30 AM)"
                    className="mt-2 w-full border border-[#ded8cd] bg-white px-3 py-2"
                  />
                </div>

                {/* Emergency Notice */}
                <div>
                  <label className="text-xs font-bold text-red-800">
                    Emergency Kitchen Alert (Leave empty if none)
                  </label>
                  <input
                    value={websiteSettings.emergencyNotice || ''}
                    onChange={(e) =>
                      setWebsiteSettings({ ...websiteSettings, emergencyNotice: e.target.value })
                    }
                    placeholder="e.g. Heavy rain in Greater Noida: deliveries may have a 15-minute delay"
                    className="mt-1 w-full border border-red-200 bg-red-50/50 px-3 py-2 text-xs outline-none focus:border-red-400"
                  />
                </div>

                <div className="border-t border-[#f2ede4] pt-4">
                  <button
                    type="submit"
                    className="bg-[#354b37] px-8 py-3 text-xs font-bold uppercase tracking-wider text-white shadow-sm hover:bg-[#253627]"
                  >
                    Save &amp; Apply All Website Changes
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* 4. CUSTOMERS & SUBSCRIPTIONS */}
          {section === 'customers' && (
            <div className="space-y-6">
              <div className="border border-[#e6e0d5] bg-white p-6">
                <h2 className="font-editorial text-xl font-bold text-[#29251f]">
                  Registered Customers ({customers.length})
                </h2>
                <div className="mt-4 divide-y divide-[#f2ede4]">
                  {customers.map((c) => (
                    <div key={c.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs">
                      <div>
                        <strong className="text-sm text-[#29251f]">{c.name}</strong>
                        <div className="text-[#77736b]">
                          {c.email} • {c.phone} • {c.dietaryPreference}
                        </div>
                        <div className="text-[11px] text-[#354b37]">
                          Orders: {c.orders.length} • Subscriptions: {c.subscriptions.length}
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <a href={`tel:${c.phone}`} className="inline-flex items-center gap-1 border border-[#ded8cd] px-2.5 py-1.5 font-semibold">
                          <Phone className="h-3 w-3" /> Call
                        </a>
                        <a
                          href={`https://wa.me/91${c.phone.replace(/[^0-9]/g, '').slice(-10)}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 bg-[#25D366] px-2.5 py-1.5 font-bold text-[#0f2918]"
                        >
                          <MessageCircle className="h-3 w-3" /> WhatsApp
                        </a>
                        <button
                          type="button"
                          onClick={() => setSelectedCustomer(selectedCustomer?.id === c.id ? null : c)}
                          className="bg-[#29251f] px-3 py-1.5 font-bold text-white"
                        >
                          {selectedCustomer?.id === c.id ? 'Hide History' : 'View Orders'}
                        </button>
                      </div>
                      {selectedCustomer?.id === c.id && (
                        <div className="w-full bg-[#f7f4ed] p-3 text-[11px]">
                          {c.orders.length === 0 ? (
                            'No orders placed by this customer yet.'
                          ) : (
                            c.orders.map((ord) => (
                              <div key={ord.id}>
                                {ord.orderNumber} — ₹{ord.totalAmount} — {ord.status} ({ord.paymentStatus})
                              </div>
                            ))
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="border border-[#e6e0d5] bg-white p-6">
                <h2 className="font-editorial text-xl font-bold text-[#29251f]">
                  Tiffin Subscriptions ({subscriptions.length})
                </h2>
                <div className="mt-4 space-y-3">
                  {subscriptions.length === 0 ? (
                    <p className="text-xs text-[#77736b]">No tiffin subscriptions created yet.</p>
                  ) : (
                    subscriptions.map((sub) => (
                      <div key={sub.id} className="border border-[#e6e0d5] p-4 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <strong>{sub.subscriptionNumber}</strong> — {sub.planName} ({sub.user?.name}, {sub.user?.phone})
                            <div className="text-[#77736b]">
                              {sub.startDate} → {sub.endDate} • {sub.sectorName} • ₹{sub.totalPrice} ({sub.paymentStatus})
                            </div>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            <select
                              value={sub.status}
                              onChange={(e) => updateSubscription(sub.id, { status: e.target.value })}
                              className="border border-[#ded8cd] bg-white px-2.5 py-1 font-bold"
                            >
                              {['ACTIVE', 'PAUSED', 'PAUSE_REQUESTED', 'RESUME_REQUESTED', 'CANCEL_REQUESTED', 'CANCELLED', 'COMPLETED'].map((st) => (
                                <option key={st} value={st}>{st}</option>
                              ))}
                            </select>
                            {sub.paymentStatus !== 'PAID' && (
                              <button
                                type="button"
                                onClick={() => updateSubscription(sub.id, { paymentStatus: 'PAID' })}
                                className="bg-emerald-700 px-3 py-1 font-bold text-white"
                              >
                                Confirm Pay
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 5. PAYMENTS & REFUNDS */}
          {section === 'payments' && (
            <div className="space-y-6">
              <div className="border border-[#e6e0d5] bg-white p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="font-editorial text-xl font-bold text-[#29251f]">Payment Ledger</h2>
                  <div className="flex flex-wrap gap-1.5">
                    {['ALL', 'PAID', 'VERIFICATION_REQUESTED', 'PAYMENT_PENDING', 'FAILED', 'REFUNDED'].map((f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => setPaymentFilter(f)}
                        className={`px-3 py-1 text-[11px] font-bold ${
                          paymentFilter === f ? 'bg-[#354b37] text-white' : 'bg-[#f7f4ed] text-[#55514a]'
                        }`}
                      >
                        {f}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mt-4 space-y-3">
                  {filteredPaymentOrders.length === 0 ? (
                    <p className="text-xs text-[#77736b]">No payments in this category.</p>
                  ) : (
                    filteredPaymentOrders.map((o) => (
                      <div key={o.id} className="flex flex-wrap items-center justify-between gap-3 border border-[#eee9e0] p-3 text-xs">
                        <div>
                          <strong>{o.orderNumber}</strong> • {o.customerName} ({o.customerPhone})
                          <div className="text-[#77736b]">
                            ₹{o.totalAmount} • {o.paymentMethod} • Status: <strong>{o.paymentStatus}</strong>
                            {o.transactionRef && ` • UTR/Ref: ${o.transactionRef}`}
                          </div>
                        </div>
                        <div className="flex gap-2">
                          {o.paymentStatus !== 'PAID' && o.paymentStatus !== 'REFUNDED' && (
                            <>
                              <button
                                type="button"
                                onClick={() => verifyPayment(o.id, 'CONFIRM')}
                                className="bg-emerald-700 px-3 py-1.5 font-bold text-white"
                              >
                                Confirm Paid
                              </button>
                              <button
                                type="button"
                                onClick={() => verifyPayment(o.id, 'MARK_FAILED')}
                                className="border border-red-300 px-3 py-1.5 font-bold text-red-700"
                              >
                                Mark Failed
                              </button>
                            </>
                          )}
                          {o.paymentStatus === 'PAID' && (
                            <button
                              type="button"
                              onClick={() =>
                                setRefundDraft({
                                  orderId: o.id,
                                  amount: String(o.totalAmount),
                                  reason: '',
                                  referenceId: '',
                                })
                              }
                              className="border border-[#c65d32] px-3 py-1.5 font-bold text-[#c65d32]"
                            >
                              Record Refund
                            </button>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {refundDraft.orderId && (
                  <form onSubmit={handleRecordRefund} className="mt-5 border border-[#c65d32] bg-[#fff8f3] p-4 space-y-3 text-xs">
                    <strong>Record Refund</strong>
                    <div className="grid gap-3 sm:grid-cols-3">
                      <input
                        type="number"
                        required
                        value={refundDraft.amount}
                        onChange={(e) => setRefundDraft({ ...refundDraft, amount: e.target.value })}
                        placeholder="Refund Amount ₹"
                        className="border border-[#ded8cd] bg-white px-3 py-2"
                      />
                      <input
                        required
                        value={refundDraft.reason}
                        onChange={(e) => setRefundDraft({ ...refundDraft, reason: e.target.value })}
                        placeholder="Reason for refund"
                        className="border border-[#ded8cd] bg-white px-3 py-2"
                      />
                      <input
                        value={refundDraft.referenceId}
                        onChange={(e) => setRefundDraft({ ...refundDraft, referenceId: e.target.value })}
                        placeholder="Bank / UPI Refund Ref"
                        className="border border-[#ded8cd] bg-white px-3 py-2"
                      />
                    </div>
                    <div className="flex gap-2">
                      <button type="submit" className="bg-[#c65d32] px-4 py-2 font-bold text-white">Save Refund</button>
                      <button type="button" onClick={() => setRefundDraft({ orderId: null, amount: '', reason: '', referenceId: '' })} className="border px-4 py-2">Cancel</button>
                    </div>
                  </form>
                )}
              </div>

              {paymentsData.refunds?.length > 0 && (
                <div className="border border-[#e6e0d5] bg-white p-6">
                  <h3 className="font-editorial text-lg font-bold">Refund Records</h3>
                  <div className="mt-3 space-y-2 text-xs">
                    {paymentsData.refunds.map((r) => (
                      <div key={r.id} className="flex justify-between border-b border-[#f2ede4] pb-2">
                        <span>{r.order?.orderNumber} — ₹{r.amount} ({r.reason})</span>
                        <span>Ref: {r.referenceId}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 6. DELIVERY COVERAGE & SLOTS */}
          {section === 'delivery' && (
            <div className="space-y-6">
              <form onSubmit={handleAddSector} className="border border-[#e6e0d5] bg-white p-6 space-y-4">
                <h2 className="font-editorial text-xl font-bold text-[#29251f]">
                  Add Delivery Sector (Disabled by Default Until Enabled)
                </h2>
                <div className="grid gap-3 sm:grid-cols-4">
                  <select
                    value={newSector.city}
                    onChange={(e) => setNewSector({ ...newSector, city: e.target.value })}
                    className="border border-[#ded8cd] bg-white px-3 py-2 text-xs"
                  >
                    <option>Greater Noida</option>
                    <option>Noida</option>
                  </select>
                  <input
                    required
                    value={newSector.name}
                    onChange={(e) => setNewSector({ ...newSector, name: e.target.value })}
                    placeholder="Sector / Area Name"
                    className="border border-[#ded8cd] px-3 py-2 text-xs"
                  />
                  <input
                    type="number"
                    required
                    value={newSector.deliveryCharge}
                    onChange={(e) => setNewSector({ ...newSector, deliveryCharge: e.target.value })}
                    placeholder="Delivery Fee ₹"
                    className="border border-[#ded8cd] px-3 py-2 text-xs"
                  />
                  <input
                    type="number"
                    required
                    value={newSector.minOrderAmount}
                    onChange={(e) => setNewSector({ ...newSector, minOrderAmount: e.target.value })}
                    placeholder="Min Order ₹"
                    className="border border-[#ded8cd] px-3 py-2 text-xs"
                  />
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <input
                    value={newSector.estimatedTime}
                    onChange={(e) => setNewSector({ ...newSector, estimatedTime: e.target.value })}
                    placeholder="ETA (e.g. 35-45 mins)"
                    className="border border-[#ded8cd] px-3 py-2 text-xs"
                  />
                  <input
                    value={newSector.defaultPersonnelName}
                    onChange={(e) => setNewSector({ ...newSector, defaultPersonnelName: e.target.value })}
                    placeholder="Assigned Rider Name"
                    className="border border-[#ded8cd] px-3 py-2 text-xs"
                  />
                  <label className="flex items-center gap-2 text-xs font-semibold">
                    <input
                      type="checkbox"
                      checked={newSector.isEnabled}
                      onChange={(e) => setNewSector({ ...newSector, isEnabled: e.target.checked })}
                    />
                    Enable for customers immediately
                  </label>
                </div>
                <button type="submit" className="bg-[#354b37] px-5 py-2.5 text-xs font-bold text-white">
                  Add Sector
                </button>
              </form>

              <div className="border border-[#e6e0d5] bg-white p-6">
                <h3 className="font-editorial text-xl font-bold text-[#29251f]">
                  Noida &amp; Greater Noida Sectors ({sectors.length})
                </h3>
                <p className="mt-1 text-xs text-[#77736b]">
                  Customers only see sectors where <strong>Serviceable (Enabled)</strong> is turned ON.
                </p>
                <div className="mt-4 divide-y divide-[#f2ede4]">
                  {sectors.map((s) => (
                    <div key={s.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs">
                      <div>
                        <strong className="text-sm text-[#29251f]">{s.city} — {s.name}</strong>
                        <div className="text-[#77736b]">
                          Fee: ₹{s.deliveryCharge} • Min Order: ₹{s.minOrderAmount} • ETA: {s.estimatedTime} • Rider: {s.defaultPersonnelName || 'Unassigned'}
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            updateSector(s.id, {
                              isEnabled: !s.isEnabled,
                              deliveryStatus: !s.isEnabled ? 'ACTIVE' : 'PAUSED',
                            })
                          }
                          className={`px-3 py-1.5 font-bold ${
                            s.isEnabled ? 'bg-emerald-700 text-white' : 'bg-stone-200 text-stone-700'
                          }`}
                        >
                          {s.isEnabled ? 'Serviceable (ON)' : 'Hidden / Disabled'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const fee = window.prompt(`Delivery charge (₹) for ${s.name}:`, String(s.deliveryCharge));
                            if (fee !== null && !Number.isNaN(Number(fee))) {
                              updateSector(s.id, { deliveryCharge: Number(fee) });
                            }
                          }}
                          className="border border-[#ded8cd] px-2.5 py-1.5 font-semibold"
                        >
                          Edit Fee
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="border border-[#e6e0d5] bg-white p-6">
                <h3 className="font-editorial text-xl font-bold text-[#29251f]">Delivery Time Slots</h3>
                <div className="mt-4 divide-y divide-[#f2ede4]">
                  {slots.map((sl) => (
                    <div key={sl.id} className="flex items-center justify-between py-2.5 text-xs">
                      <div>
                        <strong>{sl.label}</strong> ({sl.mealType} • Cutoff {sl.cutoffTime})
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleSlot(sl)}
                        className={`px-3 py-1 font-bold ${
                          sl.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'
                        }`}
                      >
                        {sl.isActive ? 'Active' : 'Disabled'}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 7. OFFERS & WHATSAPP LOGS */}
          {section === 'offers' && (
            <div className="space-y-6">
              <form onSubmit={handleAddCoupon} className="border border-[#e6e0d5] bg-white p-6 space-y-3">
                <h2 className="font-editorial text-xl font-bold">Create Coupon / Festival Offer</h2>
                <div className="grid gap-3 sm:grid-cols-3 text-xs">
                  <input
                    required
                    value={newCoupon.code}
                    onChange={(e) => setNewCoupon({ ...newCoupon, code: e.target.value.toUpperCase() })}
                    placeholder="CODE (e.g. DIWALI50)"
                    className="border border-[#ded8cd] px-3 py-2 uppercase"
                  />
                  <input
                    required
                    value={newCoupon.title}
                    onChange={(e) => setNewCoupon({ ...newCoupon, title: e.target.value })}
                    placeholder="Offer Title"
                    className="border border-[#ded8cd] px-3 py-2"
                  />
                  <select
                    value={newCoupon.offerType}
                    onChange={(e) => setNewCoupon({ ...newCoupon, offerType: e.target.value })}
                    className="border border-[#ded8cd] bg-white px-3 py-2"
                  >
                    <option value="COUPON">Coupon Code</option>
                    <option value="FIRST_ORDER">First Order</option>
                    <option value="REPEAT_CUSTOMER">Repeat Customer</option>
                    <option value="FESTIVAL">Festival Offer</option>
                  </select>
                </div>
                <div className="grid gap-3 sm:grid-cols-4 text-xs">
                  <select
                    value={newCoupon.discountType}
                    onChange={(e) => setNewCoupon({ ...newCoupon, discountType: e.target.value })}
                    className="border border-[#ded8cd] bg-white px-3 py-2"
                  >
                    <option value="FLAT">Flat ₹</option>
                    <option value="PERCENT">Percent %</option>
                  </select>
                  <input
                    type="number"
                    required
                    value={newCoupon.discountValue}
                    onChange={(e) => setNewCoupon({ ...newCoupon, discountValue: e.target.value })}
                    placeholder="Discount Value"
                    className="border border-[#ded8cd] px-3 py-2"
                  />
                  <input
                    type="number"
                    required
                    value={newCoupon.minOrderAmount}
                    onChange={(e) => setNewCoupon({ ...newCoupon, minOrderAmount: e.target.value })}
                    placeholder="Min Order ₹"
                    className="border border-[#ded8cd] px-3 py-2"
                  />
                  <input
                    type="date"
                    required
                    value={newCoupon.validUntil}
                    onChange={(e) => setNewCoupon({ ...newCoupon, validUntil: e.target.value })}
                    className="border border-[#ded8cd] px-3 py-2"
                  />
                </div>
                <input
                  required
                  value={newCoupon.description}
                  onChange={(e) => setNewCoupon({ ...newCoupon, description: e.target.value })}
                  placeholder="Short description for customers"
                  className="w-full border border-[#ded8cd] px-3 py-2 text-xs"
                />
                <button type="submit" className="bg-[#354b37] px-5 py-2 text-xs font-bold text-white">
                  Create Offer
                </button>
              </form>

              <div className="border border-[#e6e0d5] bg-white p-6">
                <h3 className="font-editorial text-lg font-bold">Active &amp; Past Coupons</h3>
                <div className="mt-3 divide-y divide-[#f2ede4] text-xs">
                  {coupons.map((c) => (
                    <div key={c.id} className="flex items-center justify-between py-2.5">
                      <div>
                        <strong className="text-[#c65d32]">{c.code}</strong> — {c.title} (Used {c.usedCount} times)
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          await api.patch(`/admin/coupons/${c.id}`, { isActive: !c.isActive });
                          loadAll();
                        }}
                        className={`px-3 py-1 font-bold ${c.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-stone-200'}`}
                      >
                        {c.isActive ? 'Active' : 'Disabled'}
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Customer Enquiries & WhatsApp Leads */}
              <div className="border border-[#e6e0d5] bg-white p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-editorial text-lg font-bold">Customer Website &amp; WhatsApp Enquiries</h3>
                    <p className="mt-0.5 text-xs text-[#77736b]">
                      Leads submitted from the contact form on homepage
                    </p>
                  </div>
                  <span className="rounded-full bg-[#f7f4ed] px-3 py-1 text-xs font-bold text-[#354b37]">
                    {notifData.enquiries?.length || 0} Total Leads
                  </span>
                </div>
                <div className="mt-4 space-y-3 text-xs">
                  {(!notifData.enquiries || notifData.enquiries.length === 0) ? (
                    <p className="text-[#77736b]">No enquiries received yet.</p>
                  ) : (
                    notifData.enquiries.map((enq) => (
                      <div key={enq.id} className="border border-[#eee9e0] p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <span className="font-bold text-[#29251f] text-sm">{enq.name}</span>
                            <span className="ml-2 font-mono text-[#77736b]">{enq.phone}</span>
                            <span className="ml-2 rounded bg-[#f7f4ed] px-2 py-0.5 text-[10px] font-semibold text-[#8a5d3b]">
                              {enq.location}{enq.sectorName ? ` · ${enq.sectorName}` : ''}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <a
                              href={`https://wa.me/91${enq.phone.replace(/[^0-9]/g, '').slice(-10)}?text=${encodeURIComponent(`Hello ${enq.name}, thank you for contacting Ghar Ka Khana! We received your enquiry for ${enq.preference}.`)}`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 rounded bg-[#25D366] px-2.5 py-1 text-[11px] font-bold text-black hover:bg-[#20ba59]"
                            >
                              <MessageCircle className="h-3 w-3" /> Chat on WhatsApp
                            </a>
                            <select
                              value={enq.status}
                              onChange={async (e) => {
                                await api.patch(`/admin/enquiries/${enq.id}`, { status: e.target.value });
                                loadAll();
                              }}
                              className={`border px-2 py-1 text-[11px] font-bold ${
                                enq.status === 'NEW'
                                  ? 'border-amber-300 bg-amber-50 text-amber-900'
                                  : enq.status === 'CONTACTED'
                                  ? 'border-blue-300 bg-blue-50 text-blue-900'
                                  : 'border-emerald-300 bg-emerald-50 text-emerald-900'
                              }`}
                            >
                              <option value="NEW">NEW</option>
                              <option value="CONTACTED">CONTACTED</option>
                              <option value="CONVERTED">CONVERTED</option>
                            </select>
                          </div>
                        </div>
                        <div className="mt-2 text-[#55514a]">
                          <strong className="text-[#354b37]">Requirement:</strong> {enq.preference}
                        </div>
                        {enq.message && (
                          <p className="mt-1 rounded bg-[#faf8f5] p-2 text-[#615c53]">
                            &ldquo;{enq.message}&rdquo;
                          </p>
                        )}
                        <div className="mt-2 text-[10px] text-[#99948a]">
                          Received: {new Date(enq.createdAt).toLocaleString()}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="border border-[#e6e0d5] bg-white p-6">
                <h3 className="font-editorial text-lg font-bold">WhatsApp Notification Dispatch Logs</h3>
                <div className="mt-3 space-y-2 text-xs">
                  {notifData.logs.length === 0 ? (
                    <p className="text-[#77736b]">No WhatsApp notifications logged yet.</p>
                  ) : (
                    notifData.logs.map((log) => (
                      <div key={log.id} className="border border-[#eee9e0] p-3">
                        <div className="flex justify-between font-bold">
                          <span>{log.order?.orderNumber || log.eventType} → {log.recipientPhone}</span>
                          <span>{log.providerMode} • {log.status}</span>
                        </div>
                        {log.errorDetail && <p className="mt-1 text-[11px] text-amber-800">{log.errorDetail}</p>}
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 8. REPORTS & ANALYTICS */}
          {section === 'analytics' && analytics && (
            <div className="space-y-6">
              <div className="grid gap-6 md:grid-cols-2">
                <div className="border border-[#e6e0d5] bg-white p-6">
                  <h3 className="font-editorial text-xl font-bold text-[#29251f]">
                    Daily Sales (Last 14 Days)
                  </h3>
                  <div className="mt-4 space-y-2 text-xs">
                    {analytics.dailySales.slice(-7).map((d) => (
                      <div key={d.date} className="flex items-center gap-3">
                        <span className="w-24 text-[#77736b]">{d.date}</span>
                        <div className="h-3 flex-1 bg-[#f7f4ed]">
                          <div
                            className="h-3 bg-[#354b37]"
                            style={{ width: `${Math.min(100, d.revenue > 0 ? Math.max(8, d.revenue / 20) : 0)}%` }}
                          />
                        </div>
                        <span className="w-24 text-right font-bold">₹{d.revenue} ({d.orders})</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="border border-[#e6e0d5] bg-white p-6">
                  <h3 className="font-editorial text-xl font-bold text-[#29251f]">
                    Subscription Revenue &amp; Growth
                  </h3>
                  <div className="mt-4 space-y-3 text-xs">
                    <div className="flex justify-between border-b border-[#f2ede4] pb-2">
                      <span>Confirmed Subscription Revenue</span>
                      <strong className="text-base text-[#354b37]">
                        ₹{analytics.subscriptionBreakdown.paidRevenue}
                      </strong>
                    </div>
                    <div className="flex justify-between border-b border-[#f2ede4] pb-2">
                      <span>Pending Subscription Payments</span>
                      <strong className="text-base text-[#c65d32]">
                        ₹{analytics.subscriptionBreakdown.pendingRevenue}
                      </strong>
                    </div>
                    <div className="flex justify-between">
                      <span>Total Active/Requested Subscriptions</span>
                      <strong>{analytics.subscriptionBreakdown.totalCount}</strong>
                    </div>
                    <div className="pt-2">
                      <strong className="block text-[#5c3d28]">Customer Growth by Month:</strong>
                      {analytics.customerGrowth.map((g) => (
                        <div key={g.month} className="mt-1 flex justify-between text-[#6f6b62]">
                          <span>{g.month}</span>
                          <span>+{g.newCustomers} customers</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid gap-6 md:grid-cols-2">
                <div className="border border-[#e6e0d5] bg-white p-6">
                  <h3 className="font-editorial text-xl font-bold text-[#29251f]">Bestselling Food Items</h3>
                  <div className="mt-3 space-y-2 text-xs">
                    {analytics.bestsellingFood.length === 0 ? (
                      <p className="text-[#77736b]">Sales ranking populates as orders are placed.</p>
                    ) : (
                      analytics.bestsellingFood.map((b) => (
                        <div key={b.itemName} className="flex justify-between border-b border-[#f2ede4] pb-2">
                          <strong>{b.itemName}</strong>
                          <span>{b.quantitySold} sold • ₹{b.revenue}</span>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div className="border border-[#e6e0d5] bg-white p-6">
                  <h3 className="font-editorial text-xl font-bold text-[#29251f]">Weekly &amp; Monthly Revenue</h3>
                  <div className="mt-3 space-y-2 text-xs">
                    {analytics.monthlyRevenue.length === 0 ? (
                      <p className="text-[#77736b]">Monthly revenue populates as orders are confirmed paid.</p>
                    ) : (
                      analytics.monthlyRevenue.map((m) => (
                        <div key={m.month} className="flex justify-between border-b border-[#f2ede4] pb-2">
                          <strong>Month {m.month}</strong>
                          <span>{m.orders} orders • ₹{m.revenue}</span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
