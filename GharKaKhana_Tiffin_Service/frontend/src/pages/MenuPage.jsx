import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Sparkles, Flame } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import FoodCard from '../components/FoodCard';
import CustomizationModal from '../components/CustomizationModal';

export default function MenuPage() {
  const [categories, setCategories] = useState([]);
  const [items, setItems] = useState([]);
  const [activeCategory, setActiveCategory] = useState('all');
  const [search, setSearch] = useState('');
  const [onlySpecial, setOnlySpecial] = useState(false);
  const [onlyBestseller, setOnlyBestseller] = useState(false);
  const [loading, setLoading] = useState(true);
  const [customizingItem, setCustomizingItem] = useState(null);

  const { user } = useAuth();
  const { addItem } = useCart();
  const navigate = useNavigate();

  useEffect(() => {
    Promise.all([api.get('/menu/categories'), api.get('/menu/items')])
      .then(([catRes, itemRes]) => {
        setCategories(catRes.categories || []);
        setItems(itemRes.items || []);
      })
      .finally(() => setLoading(false));
  }, []);

  const filtered = items.filter((item) => {
    if (activeCategory !== 'all' && item.category?.slug !== activeCategory) return false;
    if (onlySpecial && !item.isTodaysSpecial) return false;
    if (onlyBestseller && !item.isBestseller) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return (
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        (item.tags || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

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

  return (
    <div className="bg-[#f8f6f1] py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="border-b border-[#e6e0d5] pb-8">
          <span className="text-[10px] font-bold uppercase tracking-[2.4px] text-[#c65d32]">
            FRESH HOMEMADE MENU
          </span>
          <h1 className="font-editorial mt-2 text-4xl font-bold text-[#29251f] sm:text-5xl">
            Made for your <em className="italic text-[#c65d32]">everyday.</em>
          </h1>
          <p className="mt-3 max-w-2xl text-sm text-[#77736b]">
            Browse all 9 categories — from morning parathas and office lunch boxes to wholesome veg thalis and weekly specials. Customize roti count, spice level, and oil preference on every meal.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <div className="relative min-w-[260px] flex-1 max-w-md">
              <Search className="absolute left-3.5 top-3 h-4 w-4 text-[#8a847a]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search thali, paneer, rajma, paratha..."
                className="w-full border border-[#ded8cd] bg-white py-2.5 pl-10 pr-4 text-xs outline-none focus:border-[#c65d32]"
              />
            </div>

            <button
              type="button"
              onClick={() => setOnlySpecial(!onlySpecial)}
              className={`inline-flex items-center gap-1.5 border px-4 py-2.5 text-xs font-semibold transition ${
                onlySpecial
                  ? 'border-[#354b37] bg-[#354b37] text-white'
                  : 'border-[#ded8cd] bg-white text-[#29251f]'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              Today&apos;s Special
            </button>

            <button
              type="button"
              onClick={() => setOnlyBestseller(!onlyBestseller)}
              className={`inline-flex items-center gap-1.5 border px-4 py-2.5 text-xs font-semibold transition ${
                onlyBestseller
                  ? 'border-[#c65d32] bg-[#c65d32] text-white'
                  : 'border-[#ded8cd] bg-white text-[#29251f]'
              }`}
            >
              <Flame className="h-3.5 w-3.5" />
              Bestsellers
            </button>
          </div>
        </div>

        {/* Category Pills */}
        <div className="mt-6 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveCategory('all')}
            className={`rounded-full border px-4 py-2 text-xs font-semibold transition ${
              activeCategory === 'all'
                ? 'border-[#354b37] bg-[#354b37] text-white'
                : 'border-[#ded8cd] bg-white text-[#5c574f] hover:border-[#354b37]'
            }`}
          >
            All Meals ({items.length})
          </button>
          {categories.map((cat) => (
            <button
              type="button"
              key={cat.id}
              onClick={() => setActiveCategory(cat.slug)}
              className={`rounded-full border px-4 py-2 text-xs font-semibold transition ${
                activeCategory === cat.slug
                  ? 'border-[#354b37] bg-[#354b37] text-white'
                  : 'border-[#ded8cd] bg-white text-[#5c574f] hover:border-[#354b37]'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="py-20 text-center text-sm text-[#77736b]">Loading fresh kitchen menu...</div>
        ) : filtered.length === 0 ? (
          <div className="mt-10 border border-[#e6e0d5] bg-white p-12 text-center">
            <p className="font-editorial text-xl text-[#29251f]">No dishes match your filter</p>
            <button
              type="button"
              onClick={() => {
                setActiveCategory('all');
                setSearch('');
                setOnlySpecial(false);
                setOnlyBestseller(false);
              }}
              className="mt-4 bg-[#354b37] px-5 py-2.5 text-xs font-bold text-white"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {filtered.map((item) => (
              <FoodCard
                key={item.id}
                item={item}
                onAddOrCustomize={handleAddOrCustomize}
                onToggleFavourite={handleToggleFavourite}
              />
            ))}
          </div>
        )}
      </div>

      <CustomizationModal
        item={customizingItem}
        onClose={() => setCustomizingItem(null)}
        onConfirm={addItem}
      />
    </div>
  );
}
