import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowUpRight, MapPin, CheckCircle2, Star, Phone, IndianRupee, Sparkles, Search, MessageCircle, ChefHat, ShieldCheck, Heart, AlertCircle } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import FoodCard from '../components/FoodCard';
import CustomizationModal from '../components/CustomizationModal';
import InteractiveKitchenMap from '../components/InteractiveKitchenMap';

export default function HomePage() {
  const [items, setItems] = useState([]);
  const [plans, setPlans] = useState([]);
  const [sectors, setSectors] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [customizingItem, setCustomizingItem] = useState(null);
  const [sectorQuery, setSectorQuery] = useState('');
  const [sectorCheckResult, setSectorCheckResult] = useState(null);

  // Local Home Cooks & Live Website Broadcast Settings
  const [cooks, setCooks] = useState([]);
  const [selectedCookLocality, setSelectedCookLocality] = useState('');
  const [siteSettings, setSiteSettings] = useState(null);

  // Enquiry form state
  const [enqForm, setEnqForm] = useState({
    name: '',
    phone: '',
    location: 'Greater Noida',
    sectorName: '',
    preference: 'Daily lunch tiffin',
    message: '',
  });
  const [enqStatus, setEnqStatus] = useState(null);

  const { user } = useAuth();
  const { addItem } = useCart();
  const navigate = useNavigate();

  useEffect(() => {
    Promise.all([
      api.get('/menu/items'),
      api.get('/subscriptions/plans'),
      api.get('/delivery/sectors'),
      api.get('/menu/reviews'),
      api.get('/offers'),
      api.get('/delivery/nearby-cooks'),
      api.get('/delivery/public-settings'),
    ])
      .then(([menuRes, planRes, secRes, revRes, offerRes, cooksRes, stgRes]) => {
        setItems(menuRes.items || []);
        setPlans(planRes.plans || []);
        setSectors(secRes.sectors || []);
        setReviews(revRes.reviews || []);
        setCoupons(offerRes.coupons || []);
        setCooks(cooksRes.workers || []);
        setSiteSettings(stgRes.setting || null);
      })
      .catch(() => {});
  }, []);

  const todaysSpecials = items.filter((i) => i.isTodaysSpecial).slice(0, 4);
  const bestsellers = items.filter((i) => i.isBestseller).slice(0, 4);
  const featuredMeals = items.filter((i) => i.isFeatured).slice(0, 4);

  const greaterNoidaSectors = sectors.filter((s) => s.city === 'Greater Noida');
  const noidaSectors = sectors.filter((s) => s.city === 'Noida');

  const handleAddOrCustomize = (item) => {
    if (item.customizable) {
      setCustomizingItem(item);
    } else {
      addItem(item, 1, {});
    }
  };

  const handleToggleFavourite = async (item) => {
    if (!user) {
      navigate('/login');
      return;
    }
    try {
      const res = await api.post(`/menu/favourites/${item.id}`, {});
      setItems((prev) =>
        prev.map((m) => (m.id === item.id ? { ...m, isFavourite: res.isFavourite } : m))
      );
    } catch {
      // ignore
    }
  };

  const handleCheckSector = async (e) => {
    e.preventDefault();
    if (!sectorQuery.trim()) return;
    try {
      const res = await api.get(`/delivery/check?q=${encodeURIComponent(sectorQuery.trim())}`);
      setSectorCheckResult(res);
    } catch {
      setSectorCheckResult({ serviceable: false, matches: [] });
    }
  };

  const handleSendEnquiry = async (e) => {
    e.preventDefault();

    const name = enqForm.name.trim();
    const phone = enqForm.phone.trim();
    const location = enqForm.location;
    const sectorName = enqForm.sectorName ? enqForm.sectorName.trim() : '';
    const preference = enqForm.preference;
    const message = enqForm.message.trim();

    const cleanPhone = '919955303969';
    const waText = [
      'Hello Ghar Ka Khana!',
      `Name: ${name}`,
      `Phone: ${phone}`,
      `Location: ${location}${sectorName ? ` (${sectorName})` : ''}`,
      `Requirement: ${preference}`,
      `Message: ${message || "Please share today's menu and tiffin details."}`,
    ].join('\n');

    const encodedText = encodeURIComponent(waText);
    const appUrl = `whatsapp://send?phone=${cleanPhone}&text=${encodedText}`;

    // Seedha WhatsApp desktop/mobile app protocol trigger (Chrome me new tab / web.whatsapp.com nahi khulega)
    const link = document.createElement('a');
    link.href = appUrl;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setEnqStatus({
      saved: true,
      whatsappUrl: appUrl,
    });

    // Also persist lead to backend database concurrently
    try {
      await api.post('/enquiries', {
        name,
        phone,
        location,
        sectorName: sectorName || null,
        preference,
        message: message || null,
      });
    } catch (err) {
      console.warn('Backend enquiry sync skipped:', err);
    }

    setEnqForm({
      name: '',
      phone: '',
      location: 'Greater Noida',
      sectorName: '',
      preference: 'Daily lunch tiffin',
      message: '',
    });
  };

  const featuredPlans = plans.filter((p) => ['daily-lunch-tiffin', 'weekly-lunch-dinner-plan', 'monthly-lunch-dinner-plan'].includes(p.slug));
  const displayPlans = featuredPlans.length === 3 ? featuredPlans : plans.slice(0, 3);

  return (
    <div>
      {/* Dynamic Website Top Notice / Emergency Broadcast from Admin Settings */}
      {siteSettings?.emergencyNotice && (
        <div className="bg-amber-600 px-4 py-2 text-center text-xs font-bold text-white shadow-inner">
          <span className="mr-1.5 inline-block">⚠️</span>
          {siteSettings.emergencyNotice}
        </div>
      )}

      {siteSettings?.isBannerActive && siteSettings?.bannerNotice && !siteSettings?.emergencyNotice && (
        <div className="bg-[#354b37] px-4 py-2 text-center text-xs font-semibold text-white">
          <span className="mr-2">🍲</span>
          {siteSettings.bannerNotice}
        </div>
      )}

      {/* 1. HERO SECTION */}
      <section className="bg-[#f7f4ed] px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-2">
          <div>
            <div className="flex items-center gap-3 text-[11px] font-bold uppercase tracking-[2.4px] text-[#c65d32]">
              <span className="h-[1px] w-7 bg-[#c65d32]" />
              REAL FOOD. REAL COMFORT.
            </div>
            <h1 className="font-editorial mt-5 text-5xl font-extrabold leading-[1.04] tracking-tight text-[#29251f] sm:text-6xl lg:text-[68px]">
              A little taste of <br />
              <em className="font-semibold italic text-[#c65d32]">home,</em> every day.
            </h1>
            <p className="mt-6 max-w-lg text-base leading-relaxed text-[#6f6b62]">
              Freshly prepared ghar ka khana, cooked in small hygienic batches with simple kitchen spices and delivered warm to your doorstep across Noida &amp; Greater Noida.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-5">
              <Link
                to="/menu"
                className="inline-flex items-center gap-3 bg-[#354b37] px-7 py-4 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-[#253627]"
              >
                Explore the menu
                <ArrowUpRight className="h-4 w-4" />
              </Link>
              <Link
                to="/tiffin-plans"
                className="inline-flex items-center gap-2 border-b border-[#c65d32] pb-1 text-xs font-bold uppercase tracking-wider text-[#29251f] hover:text-[#c65d32]"
              >
                Start a Tiffin Subscription →
              </Link>
            </div>
            <div className="mt-10 flex items-center gap-4">
              <div className="flex -space-x-1.5 text-lg text-[#c65d32]">
                <span>●</span><span>●</span><span>●</span>
              </div>
              <div>
                <strong className="block text-xs font-bold text-[#29251f]">
                  Made fresh daily for students, professionals &amp; families
                </strong>
                <span className="text-xs text-[#89847b]">
                  100% Vegetarian Home Kitchen • Starting ₹79
                </span>
              </div>
            </div>
          </div>

          <div className="relative">
            <div className="overflow-hidden border border-[#e6e0d5] bg-white p-2 shadow-xl">
              <img
                src="https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=1200&q=85"
                alt="Fresh homemade Indian thali served warm"
                className="h-[380px] w-full object-cover sm:h-[480px]"
              />
            </div>
            <div className="stamp-float absolute -left-3 top-6 grid h-24 w-24 place-content-center rounded-full bg-[#f1c477] text-center text-[10px] font-bold tracking-wider text-[#29251f] shadow-md sm:-left-6">
              MADE WITH
              <br />
              LOVE <span className="text-base text-[#c65d32]">♥</span>
            </div>
            <div className="absolute bottom-6 left-6 border border-[#e6e0d5] bg-white/95 px-5 py-3.5 shadow-md">
              <span className="block text-[9px] font-bold uppercase tracking-widest text-[#c65d32]">
                01 / DAILY SPECIAL
              </span>
              <strong className="font-editorial text-base text-[#29251f]">
                Wholesome meals, happy hearts.
              </strong>
            </div>
          </div>
        </div>
      </section>

      {/* TICKER BAR */}
      <div className="overflow-hidden bg-[#354b37] py-3.5 text-[10px] font-semibold tracking-[2px] text-white">
        <div className="animate-ticker flex gap-12 whitespace-nowrap">
          <span>✳ HOME-STYLE COOKING</span>
          <span>✳ FRESH INGREDIENTS</span>
          <span>✳ NOIDA &amp; GREATER NOIDA</span>
          <span>✳ COMFORT IN EVERY BITE</span>
          <span>✳ HYGIENIC SMALL-BATCH KITCHEN</span>
          <span>✳ DAILY, WEEKLY &amp; MONTHLY TIFFINS</span>
          <span>✳ HOME-STYLE COOKING</span>
          <span>✳ FRESH INGREDIENTS</span>
          <span>✳ NOIDA &amp; GREATER NOIDA</span>
          <span>✳ COMFORT IN EVERY BITE</span>
        </div>
      </div>

      {/* 2. BRAND INTRODUCTION */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8" id="story">
        <span className="text-[10px] font-bold uppercase tracking-[2.4px] text-[#c65d32]">
          A HOME-COOKED PROMISE
        </span>
        <div className="mt-4 grid gap-10 lg:grid-cols-2">
          <h2 className="font-editorial text-4xl font-bold leading-tight text-[#29251f] sm:text-5xl">
            Not just a meal. <br />
            <em className="font-semibold italic text-[#c65d32]">A feeling of home.</em>
          </h2>
          <div className="space-y-4">
            <p className="font-editorial text-xl leading-relaxed text-[#29251f]">
              Some days, all you need is a warm roti, comforting dal, and the familiar taste of home.
            </p>
            <p className="text-sm leading-relaxed text-[#77736b]">
              At Ghar Ka Khana, we bring everyday Indian meals to students in Knowledge Park, working professionals in Sector 62 &amp; 137, and families across Noida and Greater Noida. Our food is cooked in small batches, without heavy restaurant gravies or soda.
            </p>
            <Link
              to="/tiffin-plans"
              className="inline-flex items-center gap-3 border-b border-[#c65d32] pb-2 pt-2 text-xs font-bold uppercase tracking-wider text-[#29251f] hover:text-[#c65d32]"
            >
              Find your daily meal plan <span className="text-[#c65d32]">↗</span>
            </Link>
          </div>
        </div>
      </section>

      {/* 3. TODAY'S SPECIAL MENU */}
      {todaysSpecials.length > 0 && (
        <section className="bg-[#f8f6f1] px-4 py-16 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-[2.4px] text-[#c65d32]">
                  FRESH FROM TODAY&apos;S KADAI
                </span>
                <h2 className="font-editorial mt-2 text-3xl font-bold text-[#29251f] sm:text-4xl">
                  Today&apos;s <em className="italic text-[#c65d32]">Special Menu</em>
                </h2>
              </div>
              <Link
                to="/menu"
                className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#354b37] hover:text-[#c65d32]"
              >
                View all 9 categories <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {todaysSpecials.map((item) => (
                <FoodCard
                  key={item.id}
                  item={item}
                  onAddOrCustomize={handleAddOrCustomize}
                  onToggleFavourite={handleToggleFavourite}
                />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 4. BESTSELLING & FEATURED MEALS */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-[2.4px] text-[#c65d32]">
              CUSTOMER FAVOURITES
            </span>
            <h2 className="font-editorial mt-2 text-3xl font-bold text-[#29251f] sm:text-4xl">
              Bestselling <em className="italic text-[#c65d32]">Homemade Meals</em>
            </h2>
          </div>
          <Link
            to="/menu"
            className="bg-[#c65d32] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#a64a24]"
          >
            Order Full Menu ↗
          </Link>
        </div>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {(bestsellers.length ? bestsellers : featuredMeals).map((item) => (
            <FoodCard
              key={item.id}
              item={item}
              onAddOrCustomize={handleAddOrCustomize}
              onToggleFavourite={handleToggleFavourite}
            />
          ))}
        </div>
      </section>

      {/* 5. WHY CHOOSE US */}
      <section className="grid bg-[#eee9df] lg:grid-cols-2">
        <div className="min-h-[380px] lg:min-h-[560px]">
          <img
            src="https://images.unsplash.com/photo-1556911220-bff31c812dba?auto=format&fit=crop&w=1000&q=80"
            alt="Hygienic home kitchen preparation"
            className="h-full w-full object-cover"
          />
        </div>
        <div className="flex flex-col justify-center px-6 py-16 sm:px-12 lg:px-16">
          <span className="text-[10px] font-bold uppercase tracking-[2.4px] text-[#c65d32]">
            THE GHAR KA KHANA WAY
          </span>
          <h2 className="font-editorial mt-3 text-4xl font-bold leading-tight text-[#29251f]">
            Simple food. <br />
            <em className="italic text-[#c65d32]">Thoughtfully made.</em>
          </h2>
          <ul className="mt-8 divide-y divide-[#d7d0c3] border-y border-[#d7d0c3]">
            {[
              ['01', 'Hygienic home-kitchen preparation', 'Cooked fresh in small batches with filtered water, cold-pressed oil, and zero soda.'],
              ['02', 'Homely recipes, customizable to you', 'Choose roti count, extra sabzi, mild/medium spice, or low-oil & Jain preferences.'],
              ['03', 'Flexible tiffins with pause & resume', 'Daily, weekly & monthly lunch/dinner plans built around college & office schedules.'],
              ['04', 'Affordable everyday pricing', 'Honest homemade meals starting at ₹79 with transparent delivery charges.'],
            ].map(([no, title, desc]) => (
              <li key={no} className="flex gap-5 py-5">
                <span className="pt-1 text-xs font-bold text-[#c65d32]">{no}</span>
                <div>
                  <strong className="font-editorial text-lg text-[#29251f]">{title}</strong>
                  <p className="mt-1 text-xs leading-relaxed text-[#77736b]">{desc}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* 6. OFFERS & RETENTION BANNER */}
      {coupons.length > 0 && (
        <section className="bg-[#354b37] px-4 py-12 text-white sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[2.4px] text-[#f1c477]">
                  <Sparkles className="h-3.5 w-3.5" />
                  HOMEMADE REWARDS &amp; OFFERS
                </span>
                <h3 className="font-editorial mt-1 text-2xl font-bold sm:text-3xl">
                  Save on your first meal &amp; everyday orders
                </h3>
              </div>
              <Link
                to="/menu"
                className="bg-[#f1c477] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-[#29251f] hover:bg-white"
              >
                Apply at Checkout
              </Link>
            </div>
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {coupons.slice(0, 4).map((c) => (
                <div key={c.id} className="border border-white/15 bg-white/5 p-4">
                  <div className="flex items-center justify-between">
                    <span className="rounded bg-[#f1c477] px-2 py-0.5 text-xs font-extrabold tracking-wider text-[#29251f]">
                      {c.code}
                    </span>
                    <span className="text-[10px] uppercase tracking-wider text-[#c5cec2]">
                      {c.offerType.replace('_', ' ')}
                    </span>
                  </div>
                  <p className="mt-2.5 text-xs font-bold text-white">{c.title}</p>
                  <p className="mt-1 text-[11px] text-[#dce4d9]">{c.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 7. TIFFIN SUBSCRIPTION PLANS */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8" id="plans">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-[2.4px] text-[#c65d32]">
              YOUR DAILY DOSE OF HOME
            </span>
            <h2 className="font-editorial mt-2 text-3xl font-bold text-[#29251f] sm:text-4xl">
              Find your <em className="italic text-[#c65d32]">tiffin plan.</em>
            </h2>
          </div>
          <Link
            to="/tiffin-plans"
            className="text-xs font-bold uppercase tracking-wider text-[#c65d32] hover:underline"
          >
            Compare all 9 plans &amp; customize →
          </Link>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {displayPlans.map((plan, index) => {
            const featured = plan.isFeatured || index === 1;
            let features = [];
            try {
              features = JSON.parse(plan.featuresJson || '[]');
            } catch {
              features = [];
            }

            return (
              <div
                key={plan.id}
                className={`flex flex-col border p-8 transition ${
                  featured
                    ? 'border-[#354b37] bg-[#354b37] text-white shadow-xl'
                    : 'border-[#e6e0d5] bg-white text-[#29251f]'
                }`}
              >
                <span
                  className={`text-[10px] font-bold uppercase tracking-widest ${
                    featured ? 'text-[#f1c477]' : 'text-[#c65d32]'
                  }`}
                >
                  0{index + 1} / {plan.frequency}
                </span>
                <h3 className="font-editorial mt-4 text-2xl font-bold">{plan.name}</h3>
                <p
                  className={`mt-2 text-xs leading-relaxed ${
                    featured ? 'text-[#d4d9d0]' : 'text-[#77736b]'
                  }`}
                >
                  {plan.description}
                </p>

                <ul className="mt-5 space-y-2 text-xs">
                  {features.map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <CheckCircle2
                        className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                          featured ? 'text-[#f1c477]' : 'text-[#354b37]'
                        }`}
                      />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-auto pt-8">
                  <div className="font-editorial text-3xl font-bold">
                    ₹{plan.price}
                    <span className="ml-1 font-sans text-xs font-normal opacity-80">
                      / {plan.durationDays} {plan.durationDays === 1 ? 'day' : 'days'}
                    </span>
                  </div>
                  <Link
                    to={`/tiffin-plans?plan=${plan.slug}`}
                    className={`mt-4 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider ${
                      featured ? 'text-[#f1c477]' : 'text-[#c65d32]'
                    }`}
                  >
                    Configure &amp; Subscribe ↗
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 8. DELIVERY LOCATIONS (Only Admin-Enabled Sectors Shown!) */}
      <section className="bg-[#f4c77c] px-4 py-16 sm:px-6 lg:px-8" id="delivery">
        <div className="mx-auto max-w-7xl">
          <div className="mb-10 text-center">
            <span className="text-[10px] font-bold uppercase tracking-[2.4px] text-[#70421f]">
              HOMEMADE BY LOCAL WOMEN &amp; EXPERT CHEFS
            </span>
            <h2 className="font-editorial mt-2 text-3xl font-bold text-[#29251f] sm:text-4xl">
              Meet our local <em className="italic text-[#70421f]">home cooks &amp; kitchen hub.</em>
            </h2>
            <p className="mx-auto mt-2 max-w-2xl text-xs text-[#5e4427]">
              Every meal is prepared by local home chefs (माता जी / गृहणियां) living in your locality across Greater Noida &amp; Noida. Wholesome spices, zero preservatives, cooked in small batches.
            </p>
          </div>

          {/* Interactive Map */}
          <div className="mb-12">
            <InteractiveKitchenMap
              workers={cooks}
              kitchenSettings={siteSettings}
              selectedLocality={selectedCookLocality}
              onSelectLocality={(loc) => setSelectedCookLocality(loc)}
            />
          </div>

          {/* Nearby Home Chefs Grid */}
          <div className="mb-12">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
              <div>
                <h3 className="font-editorial text-2xl font-bold text-[#29251f]">
                  Cooks Available in Your Locality
                </h3>
                <p className="text-xs text-[#5e4427]">
                  Select your sector to see who is preparing your meal nearby
                </p>
              </div>
              <div className="flex flex-wrap gap-2 text-xs">
                {['All', 'Alpha 1', 'Beta', 'Knowledge Park', 'Sector 62', 'Sector 137'].map((loc) => (
                  <button
                    key={loc}
                    type="button"
                    onClick={() => setSelectedCookLocality(loc === 'All' ? '' : loc)}
                    className={`rounded-full px-3 py-1 font-bold transition ${
                      (loc === 'All' && !selectedCookLocality) || selectedCookLocality === loc
                        ? 'bg-[#29251f] text-white shadow-sm'
                        : 'border border-[#dca954] bg-[#fffaf0] text-[#70421f] hover:bg-white'
                    }`}
                  >
                    {loc}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {cooks
                .filter((c) => {
                  if (!selectedCookLocality) return true;
                  return c.locality.toLowerCase().includes(selectedCookLocality.toLowerCase());
                })
                .map((cook) => (
                  <div
                    key={cook.id}
                    className="overflow-hidden rounded-xl border border-[#e4b362] bg-[#fffaf0] p-5 shadow-sm transition hover:shadow-md"
                  >
                    <div className="flex items-start gap-4">
                      {cook.photoUrl ? (
                        <img
                          src={cook.photoUrl}
                          alt={cook.name}
                          className="h-16 w-16 rounded-full object-cover ring-2 ring-[#c65d32]"
                        />
                      ) : (
                        <div className="grid h-16 w-16 place-items-center rounded-full bg-[#f4e2c4] text-[#c65d32]">
                          <ChefHat className="h-8 w-8" />
                        </div>
                      )}
                      <div>
                        <div className="flex items-center gap-1.5">
                          <h4 className="font-bold text-sm text-[#29251f]">{cook.name}</h4>
                          <span className="flex items-center gap-0.5 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-900">
                            <Star className="h-3 w-3 fill-amber-500 text-amber-500" />
                            {cook.rating || 4.9}
                          </span>
                        </div>
                        <p className="text-xs font-semibold text-[#8a5d3b]">{cook.role}</p>
                        <div className="mt-1 flex items-center gap-1 text-[11px] font-bold text-[#354b37]">
                          <MapPin className="h-3.5 w-3.5 text-[#c65d32]" />
                          {cook.locality} ({cook.city})
                        </div>
                      </div>
                    </div>

                    <div className="mt-3.5 border-t border-[#f2ddb8] pt-3 text-xs">
                      <div className="text-[#6d5032]">
                        <strong>Specialty:</strong> {cook.specialty}
                      </div>
                      <div className="mt-1 flex items-center justify-between text-[11px] text-[#755b3c]">
                        <span>Exp: {cook.experienceYrs} yrs</span>
                        <span>Capacity: {cook.dailyCapacity} tiffins/day</span>
                        <span className="font-bold text-emerald-800">🟢 Available</span>
                      </div>
                    </div>

                    {cook.bio && (
                      <p className="mt-2.5 rounded bg-[#faedd7] p-2 text-[11px] text-[#6d5032]">
                        &ldquo;{cook.bio}&rdquo;
                      </p>
                    )}

                    <div className="mt-4 flex gap-2">
                      <a
                        href={`https://wa.me/919955303969?text=${encodeURIComponent(
                          `Hello Ghar Ka Khana! I would like to order tiffins prepared by ${cook.name} (${cook.locality}). Please share availability.`
                        )}`}
                        target="_blank"
                        rel="noreferrer"
                        className="flex flex-1 items-center justify-center gap-1.5 rounded bg-[#25D366] py-2 text-xs font-bold text-black hover:bg-[#20ba59]"
                      >
                        <MessageCircle className="h-3.5 w-3.5" /> Book with {cook.name.split(' ')[0]} ↗
                      </a>
                    </div>
                  </div>
                ))}
            </div>
          </div>

          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <span className="text-[10px] font-bold uppercase tracking-[2.4px] text-[#70421f]">
                SERVICEABLE AREAS
              </span>
              <h2 className="font-editorial mt-2 text-3xl font-bold text-[#29251f] sm:text-4xl">
                Check delivery to your <em className="italic text-[#70421f]">doorstep.</em>
              </h2>
              <p className="mt-3 text-xs leading-relaxed text-[#5e4427]">
                Only sectors enabled by our kitchen team are shown below as serviceable. Search your sector to verify delivery fees and estimated time.
              </p>

              <form onSubmit={handleCheckSector} className="mt-5 flex gap-2">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#755b3c]" />
                  <input
                    type="text"
                    value={sectorQuery}
                    onChange={(e) => setSectorQuery(e.target.value)}
                    placeholder="Check your sector (e.g. Alpha, Sector 62)"
                    className="w-full border border-[#dca954] bg-[#fffaf0] py-2 pl-9 pr-3 text-xs text-[#29251f] outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="bg-[#29251f] px-4 py-2 text-xs font-bold text-white hover:bg-black"
                >
                  Check
                </button>
              </form>

              {sectorCheckResult && (
                <div className="mt-3 border border-[#dca954] bg-[#fffaf0] p-3 text-xs">
                  {sectorCheckResult.serviceable ? (
                    <div className="space-y-1 text-[#253627]">
                      <strong className="flex items-center gap-1.5">
                        <CheckCircle2 className="h-4 w-4 text-[#354b37]" />
                        Serviceable Area Found!
                      </strong>
                      {sectorCheckResult.matches.map((m) => (
                        <div key={m.id}>
                          {m.name} ({m.city}) — Delivery ₹{m.deliveryCharge}, Min Order ₹{m.minOrderAmount}, ETA {m.estimatedTime}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <span className="text-[#8b2f1d]">
                      Sorry, this sector is not enabled for delivery yet.{' '}
                      <a
                        href={`https://wa.me/919955303969?text=${encodeURIComponent(
                          `Hello Ghar Ka Khana! Is delivery available for sector: ${sectorQuery}?`
                        )}`}
                        target="_blank"
                        rel="noreferrer"
                        className="font-bold underline hover:text-[#5c1f13]"
                      >
                        Contact us on WhatsApp to request expansion ↗
                      </a>
                    </span>
                  )}
                </div>
              )}
            </div>

            <div className="grid gap-6 sm:grid-cols-2 lg:col-span-7">
              <div className="border border-[#e4b362] bg-[#fff8e9] p-5">
                <h3 className="flex items-center gap-2 font-editorial text-lg font-bold text-[#29251f]">
                  <MapPin className="h-4 w-4 text-[#c65d32]" />
                  Greater Noida
                </h3>
                <div className="mt-3 flex flex-wrap gap-2">
                  {greaterNoidaSectors.length === 0 ? (
                    <span className="text-xs text-[#755b3c]">No sectors currently enabled.</span>
                  ) : (
                    greaterNoidaSectors.map((s) => (
                      <span
                        key={s.id}
                        className="border border-[#e8c682] bg-white px-2.5 py-1 text-[11px] font-medium text-[#29251f]"
                      >
                        {s.name} • ₹{s.deliveryCharge}
                      </span>
                    ))
                  )}
                </div>
              </div>

              <div className="border border-[#e4b362] bg-[#fff8e9] p-5">
                <h3 className="flex items-center gap-2 font-editorial text-lg font-bold text-[#29251f]">
                  <MapPin className="h-4 w-4 text-[#c65d32]" />
                  Noida
                </h3>
                <div className="mt-3 flex flex-wrap gap-2">
                  {noidaSectors.length === 0 ? (
                    <span className="text-xs text-[#755b3c]">No sectors currently enabled.</span>
                  ) : (
                    noidaSectors.map((s) => (
                      <span
                        key={s.id}
                        className="border border-[#e8c682] bg-white px-2.5 py-1 text-[11px] font-medium text-[#29251f]"
                      >
                        {s.name} • ₹{s.deliveryCharge}
                      </span>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 9. CUSTOMER REVIEWS */}
      {reviews.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <span className="text-[10px] font-bold uppercase tracking-[2.4px] text-[#c65d32]">
            LOVED BY NOIDA &amp; GREATER NOIDA
          </span>
          <h2 className="font-editorial mt-2 text-3xl font-bold text-[#29251f] sm:text-4xl">
            Words from our <em className="italic text-[#c65d32]">tiffin family.</em>
          </h2>
          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {reviews.slice(0, 6).map((rev) => (
              <div key={rev.id} className="border border-[#e6e0d5] bg-white p-6">
                <div className="flex items-center gap-1 text-[#e09f3e]">
                  {Array.from({ length: rev.rating }).map((_, i) => (
                    <Star key={i} className="h-4 w-4 fill-[#e09f3e]" />
                  ))}
                </div>
                <p className="mt-3 text-xs leading-relaxed text-[#55514a]">“{rev.comment}”</p>
                <div className="mt-4 border-t border-[#f2ede4] pt-3 text-xs">
                  <strong className="text-[#29251f]">{rev.user?.name || 'Verified Customer'}</strong>
                  {rev.menuItem?.name && (
                    <span className="ml-2 text-[11px] text-[#8a847a]">• {rev.menuItem.name}</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 10. CONTACT & WHATSAPP ENQUIRY */}
      <section className="bg-[#f8f6f1] px-4 py-20 sm:px-6 lg:px-8" id="contact">
        <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <span className="text-[10px] font-bold uppercase tracking-[2.4px] text-[#c65d32]">
              LET&apos;S GET YOU FED
            </span>
            <h2 className="font-editorial mt-3 text-4xl font-bold leading-tight text-[#29251f]">
              Your next meal <br />
              is just a <em className="italic text-[#c65d32]">hello away.</em>
            </h2>
            <p className="mt-4 text-xs leading-relaxed text-[#77736b]">
              Have a custom corporate tiffin enquiry, hostel group order, or dietary question? Send us an enquiry and chat directly on WhatsApp.
            </p>

            <div className="mt-8 space-y-5">
              <a
                href="https://wa.me/919955303969"
                target="_blank"
                rel="noreferrer"
                className="group flex items-center gap-4 transition hover:opacity-90"
              >
                <span className="grid h-11 w-11 place-items-center bg-[#e9e2d6] text-[#c65d32] transition group-hover:bg-[#25D366] group-hover:text-black">
                  <Phone className="h-5 w-5" />
                </span>
                <div>
                  <strong className="block text-xs font-bold text-[#29251f] transition group-hover:text-[#25D366]">
                    Order &amp; WhatsApp Desk ↗
                  </strong>
                  <span className="text-xs text-[#77736b]">+91 99553 03969</span>
                </div>
              </a>
              <div className="flex items-center gap-4">
                <span className="grid h-11 w-11 place-items-center bg-[#e9e2d6] text-[#c65d32]">
                  <IndianRupee className="h-5 w-5" />
                </span>
                <div>
                  <strong className="block text-xs font-bold text-[#29251f]">Official UPI ID</strong>
                  <span className="text-xs text-[#77736b]">connect@9955303969</span>
                </div>
              </div>
            </div>
          </div>

          <form
            onSubmit={handleSendEnquiry}
            className="grid gap-4 border border-[#e6e0d5] bg-white p-6 sm:grid-cols-2 sm:p-8 lg:col-span-7"
          >
            <div>
              <label className="text-xs font-bold text-[#615c53]">Your Name</label>
              <input
                required
                value={enqForm.name}
                onChange={(e) => setEnqForm({ ...enqForm, name: e.target.value })}
                placeholder="Enter your name"
                className="mt-1.5 w-full border border-[#ded8cd] px-3.5 py-2.5 text-xs outline-none focus:border-[#c65d32]"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-[#615c53]">Phone Number</label>
              <input
                required
                value={enqForm.phone}
                onChange={(e) => setEnqForm({ ...enqForm, phone: e.target.value })}
                placeholder="10-digit mobile number"
                className="mt-1.5 w-full border border-[#ded8cd] px-3.5 py-2.5 text-xs outline-none focus:border-[#c65d32]"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-[#615c53]">City</label>
              <select
                value={enqForm.location}
                onChange={(e) => setEnqForm({ ...enqForm, location: e.target.value })}
                className="mt-1.5 w-full border border-[#ded8cd] bg-white px-3.5 py-2.5 text-xs outline-none focus:border-[#c65d32]"
              >
                <option>Greater Noida</option>
                <option>Noida</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-bold text-[#615c53]">Requirement</label>
              <select
                value={enqForm.preference}
                onChange={(e) => setEnqForm({ ...enqForm, preference: e.target.value })}
                className="mt-1.5 w-full border border-[#ded8cd] bg-white px-3.5 py-2.5 text-xs outline-none focus:border-[#c65d32]"
              >
                <option>Daily lunch tiffin</option>
                <option>Daily dinner tiffin</option>
                <option>Lunch + dinner plan</option>
                <option>Weekly / monthly subscription</option>
                <option>Group / corporate meals</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="text-xs font-bold text-[#615c53]">Sector &amp; Message</label>
              <textarea
                rows={3}
                value={enqForm.message}
                onChange={(e) => setEnqForm({ ...enqForm, message: e.target.value })}
                placeholder="Tell us your sector, preferred delivery time, or dietary notes"
                className="mt-1.5 w-full border border-[#ded8cd] px-3.5 py-2.5 text-xs outline-none focus:border-[#c65d32]"
              />
            </div>
            <div className="sm:col-span-2">
              <button
                type="submit"
                className="flex w-full items-center justify-center gap-2 bg-[#25D366] py-3.5 text-xs font-bold uppercase tracking-wider text-[#0b2914] shadow-sm transition hover:bg-[#20ba59]"
              >
                <MessageCircle className="h-4 w-4" />
                Send Enquiry on WhatsApp ↗
              </button>
              {enqStatus?.saved && (
                <div className="mt-3 border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-900">
                  <div className="flex items-center gap-1.5 font-bold text-emerald-800">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                    <span>WhatsApp App me enquiry open ho rahi hai!</span>
                  </div>
                  <div className="mt-2 text-xs text-emerald-800">
                    Agar WhatsApp App open na hui ho, toh{' '}
                    <a
                      href={enqStatus.whatsappUrl}
                      className="font-bold underline text-emerald-950"
                    >
                      yahan click karein (Open WhatsApp App)
                    </a>
                  </div>
                </div>
              )}
              {enqStatus?.error && (
                <div className="mt-3 border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                  {enqStatus.error}
                </div>
              )}
            </div>
          </form>
        </div>
      </section>

      <CustomizationModal
        item={customizingItem}
        onClose={() => setCustomizingItem(null)}
        onConfirm={addItem}
      />
    </div>
  );
}
