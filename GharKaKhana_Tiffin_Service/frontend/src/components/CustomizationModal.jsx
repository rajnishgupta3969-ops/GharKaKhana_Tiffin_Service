import { useState } from 'react';
import { X, Plus, Minus } from 'lucide-react';
import { getCustomizationDelta, ROTI_OPTIONS_MAP } from '../context/CartContext';

const SPICE_LEVELS = ['Mild (Home-style)', 'Medium', 'Spicy'];
const FOOD_PREFERENCES = [
  'Regular Home-style',
  'Less Oil & Light',
  'Jain (No Onion, No Garlic)',
  'Extra Desi Ghee on Roti (+₹15)',
];

export default function CustomizationModal({ item, onClose, onConfirm }) {
  const [quantity, setQuantity] = useState(1);
  const [rotiOption, setRotiOption] = useState('DEFAULT');
  const [extraRice, setExtraRice] = useState(false);
  const [extraSabzi, setExtraSabzi] = useState(false);
  const [spiceLevel, setSpiceLevel] = useState('Mild (Home-style)');
  const [preference, setPreference] = useState('Regular Home-style');
  const [instructions, setInstructions] = useState('');

  if (!item) return null;

  const customization = item.customizable
    ? { rotiOption, extraRice, extraSabzi, spiceLevel, preference, instructions: instructions.trim() }
    : {};

  const delta = item.customizable ? getCustomizationDelta(customization) : 0;
  const unitPrice = Math.max(0, item.price + delta);
  const totalPrice = unitPrice * quantity;

  const handleConfirm = (e) => {
    e.preventDefault();
    onConfirm(item, quantity, customization);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto border border-[#e6e0d5] bg-[#fdfbf7] shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#e6e0d5] bg-white px-6 py-4">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-widest text-[#c65d32]">
              Customize Your Homestyle Meal
            </span>
            <h3 className="font-editorial text-xl font-bold text-[#29251f]">{item.name}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="grid h-8 w-8 place-items-center rounded-full hover:bg-[#f7f4ed]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleConfirm} className="space-y-5 p-6">
          {item.customizable && (
            <>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#5c3d28]">
                  Roti Quantity
                </label>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {Object.entries(ROTI_OPTIONS_MAP).map(([key, opt]) => (
                    <button
                      type="button"
                      key={key}
                      onClick={() => setRotiOption(key)}
                      className={`border px-3 py-2.5 text-left text-xs font-medium transition ${
                        rotiOption === key
                          ? 'border-[#354b37] bg-[#354b37] text-white'
                          : 'border-[#ded8cd] bg-white text-[#29251f] hover:border-[#354b37]'
                      }`}
                    >
                      <div>{opt.label}</div>
                      <div className="mt-0.5 text-[10px] opacity-80">
                        {opt.priceDelta === 0
                          ? 'Included'
                          : opt.priceDelta > 0
                          ? `+₹${opt.priceDelta}`
                          : `-₹${Math.abs(opt.priceDelta)}`}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#5c3d28]">
                  Add-on Portions
                </label>
                <div className="mt-2 grid grid-cols-2 gap-2.5">
                  <label
                    className={`flex cursor-pointer items-center justify-between border px-3 py-2.5 text-xs ${
                      extraRice ? 'border-[#c65d32] bg-[#fff8f3]' : 'border-[#ded8cd] bg-white'
                    }`}
                  >
                    <span>
                      <input
                        type="checkbox"
                        checked={extraRice}
                        onChange={(e) => setExtraRice(e.target.checked)}
                        className="mr-2 accent-[#c65d32]"
                      />
                      Extra Jeera Rice
                    </span>
                    <strong className="text-[#c65d32]">+₹30</strong>
                  </label>
                  <label
                    className={`flex cursor-pointer items-center justify-between border px-3 py-2.5 text-xs ${
                      extraSabzi ? 'border-[#c65d32] bg-[#fff8f3]' : 'border-[#ded8cd] bg-white'
                    }`}
                  >
                    <span>
                      <input
                        type="checkbox"
                        checked={extraSabzi}
                        onChange={(e) => setExtraSabzi(e.target.checked)}
                        className="mr-2 accent-[#c65d32]"
                      />
                      Extra Sabzi Bowl
                    </span>
                    <strong className="text-[#c65d32]">+₹45</strong>
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#5c3d28]">
                  Spice Level
                </label>
                <div className="mt-2 flex gap-2">
                  {SPICE_LEVELS.map((lvl) => (
                    <button
                      type="button"
                      key={lvl}
                      onClick={() => setSpiceLevel(lvl)}
                      className={`flex-1 border px-2 py-2 text-xs font-medium ${
                        spiceLevel === lvl
                          ? 'border-[#c65d32] bg-[#c65d32] text-white'
                          : 'border-[#ded8cd] bg-white text-[#29251f]'
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#5c3d28]">
                  Food Preference
                </label>
                <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {FOOD_PREFERENCES.map((pref) => (
                    <button
                      type="button"
                      key={pref}
                      onClick={() => setPreference(pref)}
                      className={`border px-3 py-2 text-left text-xs ${
                        preference === pref
                          ? 'border-[#354b37] bg-[#f7f4ed] font-semibold text-[#354b37]'
                          : 'border-[#ded8cd] bg-white text-[#29251f]'
                      }`}
                    >
                      {pref}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#5c3d28]">
                  Special Instructions (Optional)
                </label>
                <textarea
                  rows={2}
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                  maxLength={250}
                  placeholder="E.g., Make rotis soft without ghee, pack pickle separately..."
                  className="mt-2 w-full border border-[#ded8cd] bg-white px-3 py-2 text-xs outline-none focus:border-[#c65d32]"
                />
              </div>
            </>
          )}

          <div className="flex items-center justify-between border-t border-[#e6e0d5] pt-4">
            <div className="flex items-center border border-[#ded8cd] bg-white">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="px-3 py-2 hover:bg-[#f7f4ed]"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="px-4 text-sm font-bold">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(25, q + 1))}
                className="px-3 py-2 hover:bg-[#f7f4ed]"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>

            <button
              type="submit"
              className="bg-[#354b37] px-6 py-3 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-[#253627]"
            >
              Add to Meal Box — ₹{totalPrice}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
