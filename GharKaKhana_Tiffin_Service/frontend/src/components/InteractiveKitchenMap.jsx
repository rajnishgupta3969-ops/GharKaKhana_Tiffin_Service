import { useState, useId } from 'react';
import { MapPin, Navigation, ChefHat, Star, Phone, MessageCircle, Clock, ShieldCheck, ExternalLink } from 'lucide-react';

export default function InteractiveKitchenMap({
  workers = [],
  centerCity = 'Greater Noida',
  kitchenSettings = null,
  selectedLocality = '',
  onSelectLocality,
}) {
  const [activeWorker, setActiveWorker] = useState(null);
  const filterId = useId();

  // Normalize coordinates for Greater Noida / Noida bounding box
  // Lat: ~28.42 to ~28.66, Lng: ~77.30 to ~77.56
  const minLat = 28.42;
  const maxLat = 28.66;
  const minLng = 77.30;
  const maxLng = 77.56;

  const toPercent = (lat, lng) => {
    const defaultLat = 28.4744;
    const defaultLng = 77.5040;
    const currentLat = typeof lat === 'number' ? lat : defaultLat;
    const currentLng = typeof lng === 'number' ? lng : defaultLng;

    const x = Math.min(94, Math.max(6, ((currentLng - minLng) / (maxLng - minLng)) * 100));
    // Invert Y because latitude goes North-up
    const y = Math.min(94, Math.max(6, ((maxLat - currentLat) / (maxLat - minLat)) * 100));
    return { x, y };
  };

  const centralKitchen = {
    name: kitchenSettings?.kitchenName || 'Central Kitchen & Quality Hub',
    address: kitchenSettings?.kitchenAddress || 'Plot 14, Commercial Belt, Alpha 1, Greater Noida',
    lat: kitchenSettings?.kitchenLat || 28.4744,
    lng: kitchenSettings?.kitchenLng || 77.5040,
    status: kitchenSettings?.kitchenStatus || 'OPEN',
  };

  const centerPos = toPercent(centralKitchen.lat, centralKitchen.lng);

  return (
    <div className="overflow-hidden rounded-2xl border border-[#e6e0d5] bg-gradient-to-b from-[#fbf9f5] to-[#f4ede1] shadow-sm">
      {/* Map Header with Live Indicators */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e8dfcf] bg-white/80 px-5 py-4 backdrop-blur-sm">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-[#354b37] text-white shadow-sm">
            <Navigation className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-editorial text-lg font-bold text-[#29251f]">
                Live Kitchen &amp; Local Cook Coverage Map
              </h3>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Live Network
              </span>
            </div>
            <p className="text-xs text-[#77736b]">
              Interactive visual map showing our certified home cooks and local hub across Greater Noida &amp; Noida
            </p>
          </div>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="inline-flex items-center gap-1.5 rounded-md bg-[#354b37]/10 px-2.5 py-1 font-semibold text-[#354b37]">
            <span className="h-2.5 w-2.5 rounded-full bg-[#354b37]" /> Central Hub
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-md bg-[#c65d32]/10 px-2.5 py-1 font-semibold text-[#c65d32]">
            <span className="h-2.5 w-2.5 rounded-full bg-[#c65d32]" /> Available Home Chef (Mata Ji / Cook)
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-md bg-stone-100 px-2.5 py-1 font-semibold text-stone-600">
            <span className="h-2.5 w-2.5 rounded-full bg-stone-400" /> Busy / Off Duty
          </span>
        </div>
      </div>

      {/* Visual Canvas Representation */}
      <div className="relative h-96 w-full select-none overflow-hidden bg-[#e9f0ea]/70">
        {/* Subtle Map Grid Lines & Landmarks */}
        <svg className="absolute inset-0 h-full w-full opacity-35" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id={filterId} width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#255132" strokeWidth="0.5" strokeDasharray="2 4" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill={`url(#${filterId})`} />
          {/* Stylized Expressways */}
          <path
            d="M 50 0 C 180 120, 260 220, 480 400"
            fill="none"
            stroke="#cfbaa0"
            strokeWidth="6"
            strokeLinecap="round"
          />
          <path
            d="M 320 0 C 350 140, 520 280, 750 380"
            fill="none"
            stroke="#d4c3ab"
            strokeWidth="4"
          />
          <text x="75" y="40" fill="#7d9080" fontSize="11" fontWeight="bold">NOIDA SECTORS (18, 62, 75, 137)</text>
          <text x="55%" y="85%" fill="#7d9080" fontSize="11" fontWeight="bold">GREATER NOIDA (Alpha, Beta, Pari Chowk, KP)</text>
        </svg>

        {/* Central Kitchen Pin */}
        <div
          style={{ left: `${centerPos.x}%`, top: `${centerPos.y}%` }}
          className="absolute -translate-x-1/2 -translate-y-1/2 group z-20 cursor-pointer"
          onClick={() =>
            setActiveWorker({
              name: centralKitchen.name,
              role: 'Main Operations & Quality Dispatch Center',
              locality: centralKitchen.address,
              city: centralKitchen.city,
              specialty: 'Quality Audits, Packaging, Fast Logistics Dispatch',
              rating: 5.0,
              experienceYrs: 6,
              dailyCapacity: 250,
              isAvailable: true,
              phone: '9955303969',
              isCentralHub: true,
            })
          }
        >
          <div className="relative flex items-center justify-center">
            <span className="absolute h-10 w-10 rounded-full bg-[#354b37]/30 animate-ping" />
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#354b37] text-white shadow-lg ring-4 ring-white">
              <ShieldCheck className="h-6 w-6" />
            </div>
          </div>
          <div className="absolute left-1/2 top-12 -translate-x-1/2 whitespace-nowrap rounded-md bg-[#29251f] px-2.5 py-1 text-[11px] font-bold text-white shadow-md">
            ⭐ {centralKitchen.name}
          </div>
        </div>

        {/* Home Cooks Pins */}
        {workers.map((w, idx) => {
          const pos = toPercent(w.latitude || 28.47 + (idx * 0.03), w.longitude || 77.42 + (idx * 0.03));
          const isSelected = selectedLocality && w.locality.toLowerCase().includes(selectedLocality.toLowerCase());

          return (
            <div
              key={w.id}
              style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 z-10 cursor-pointer transition-transform duration-200 hover:scale-125 ${
                isSelected ? 'scale-125 z-30' : ''
              }`}
              onClick={() => {
                setActiveWorker(w);
                if (onSelectLocality) onSelectLocality(w.locality);
              }}
            >
              <div className="relative group">
                <div
                  className={`flex h-9 w-9 items-center justify-center rounded-full text-white shadow-md ring-2 ring-white ${
                    w.isAvailable ? 'bg-[#c65d32]' : 'bg-stone-500'
                  }`}
                >
                  <ChefHat className="h-4 w-4" />
                </div>
                <div className="absolute left-1/2 -top-8 -translate-x-1/2 whitespace-nowrap rounded bg-white px-2 py-0.5 text-[10px] font-bold text-[#29251f] shadow-sm border border-[#e6e0d5] group-hover:scale-110">
                  {w.name.split(' ')[0]} ({w.locality.split(' ')[0]})
                </div>
              </div>
            </div>
          );
        })}

        {/* Selected Cook Details Popover */}
        {activeWorker && (
          <div className="absolute bottom-4 left-4 right-4 z-40 mx-auto max-w-lg rounded-xl border border-[#ded8cd] bg-white p-4 shadow-xl sm:left-6">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                {activeWorker.photoUrl ? (
                  <img
                    src={activeWorker.photoUrl}
                    alt={activeWorker.name}
                    className="h-12 w-12 rounded-full object-cover ring-2 ring-[#c65d32]"
                  />
                ) : (
                  <div className="grid h-12 w-12 place-items-center rounded-full bg-[#f7f4ed] text-[#c65d32] font-bold">
                    <ChefHat className="h-6 w-6" />
                  </div>
                )}
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="font-bold text-sm text-[#29251f]">{activeWorker.name}</h4>
                    <span className="flex items-center gap-0.5 rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                      <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                      {activeWorker.rating || 4.9}
                    </span>
                    <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                      activeWorker.isAvailable ? 'bg-emerald-100 text-emerald-800' : 'bg-stone-100 text-stone-600'
                    }`}>
                      {activeWorker.isAvailable ? 'Available Now' : 'Off-Duty'}
                    </span>
                  </div>
                  <p className="text-xs text-[#77736b]">
                    {activeWorker.role} • <strong>{activeWorker.locality}</strong> ({activeWorker.city})
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setActiveWorker(null)}
                className="rounded-full bg-stone-100 px-2 py-1 text-xs font-bold text-stone-500 hover:bg-stone-200"
              >
                ✕
              </button>
            </div>

            <div className="mt-2.5 grid grid-cols-2 gap-2 border-t border-[#f2ede4] pt-2.5 text-[11px]">
              <div>
                <span className="text-[#8a847a]">Specialty:</span>
                <p className="font-semibold text-[#29251f]">{activeWorker.specialty}</p>
              </div>
              <div>
                <span className="text-[#8a847a]">Experience &amp; Capacity:</span>
                <p className="font-semibold text-[#29251f]">
                  {activeWorker.experienceYrs} yrs exp • {activeWorker.dailyCapacity} tiffins/day
                </p>
              </div>
            </div>

            {activeWorker.bio && (
              <p className="mt-2 rounded bg-[#faf8f5] p-2 text-[11px] text-[#615c53]">
                &ldquo;{activeWorker.bio}&rdquo;
              </p>
            )}

            <div className="mt-3 flex flex-wrap gap-2">
              <a
                href={`https://wa.me/919955303969?text=${encodeURIComponent(
                  `Hello Ghar Ka Khana! I would like to request meals prepared by ${activeWorker.name} (${activeWorker.locality}).`
                )}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded bg-[#25D366] px-3 py-1.5 text-xs font-bold text-black hover:bg-[#20ba59]"
              >
                <MessageCircle className="h-3.5 w-3.5" /> Book Meals with {activeWorker.name.split(' ')[0]} ↗
              </a>
              <a
                href="https://maps.google.com/?q=Alpha+1+Greater+Noida"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded border border-[#ded8cd] px-3 py-1.5 text-xs font-semibold text-[#55514a] hover:bg-stone-50"
              >
                <ExternalLink className="h-3.5 w-3.5" /> View on Google Maps
              </a>
            </div>
          </div>
        )}
      </div>

      {/* Footer Info strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white px-5 py-3 text-xs text-[#77736b]">
        <div className="flex items-center gap-2">
          <MapPin className="h-4 w-4 text-[#c65d32]" />
          <span>Click any pin to inspect the cook&apos;s details, specialties, and request custom tiffin boxes.</span>
        </div>
        <div className="font-semibold text-[#354b37]">
          Showing {workers.length} Certified Local Home Kitchen Cooks
        </div>
      </div>
    </div>
  );
}
