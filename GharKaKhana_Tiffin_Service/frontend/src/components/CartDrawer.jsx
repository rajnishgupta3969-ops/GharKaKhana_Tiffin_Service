import { useNavigate } from 'react-router-dom';
import { X, Plus, Minus, Trash2, ShoppingBag, ArrowRight } from 'lucide-react';
import { getCustomizationDelta, ROTI_OPTIONS_MAP, useCart } from '../context/CartContext';

export default function CartDrawer() {
  const { items, drawerOpen, setDrawerOpen, updateQuantity, removeItem, subtotal, count } = useCart();
  const navigate = useNavigate();

  if (!drawerOpen) return null;

  const formatCustomText = (c = {}) => {
    const parts = [];
    if (c.rotiOption && c.rotiOption !== 'DEFAULT' && ROTI_OPTIONS_MAP[c.rotiOption]) {
      parts.push(ROTI_OPTIONS_MAP[c.rotiOption].label);
    }
    if (c.extraRice) parts.push('Extra Rice');
    if (c.extraSabzi) parts.push('Extra Sabzi');
    if (c.spiceLevel) parts.push(c.spiceLevel);
    if (c.preference && c.preference !== 'Regular Home-style') parts.push(c.preference);
    if (c.instructions) parts.push(`Note: "${c.instructions}"`);
    return parts.join(' • ');
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-xs">
      <div className="flex h-full w-full max-w-md flex-col bg-[#fdfbf7] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#e6e0d5] bg-white px-6 py-4">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5 text-[#c65d32]" />
            <h2 className="font-editorial text-xl font-bold text-[#29251f]">
              Your Meal Box ({count})
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            className="grid h-8 w-8 place-items-center rounded-full hover:bg-[#f7f4ed]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {items.length === 0 ? (
            <div className="py-16 text-center">
              <p className="font-editorial text-xl text-[#29251f]">Your meal box is empty</p>
              <p className="mt-2 text-xs text-[#77736b]">
                Add warm thalis, paneer combos, or parathas from our fresh daily kitchen menu.
              </p>
              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  navigate('/menu');
                }}
                className="mt-6 bg-[#354b37] px-6 py-3 text-xs font-bold uppercase tracking-wider text-white"
              >
                Explore Menu
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {items.map((entry) => {
                const customDelta = entry.menuItem.customizable
                  ? getCustomizationDelta(entry.customization)
                  : 0;
                const unitPrice = Math.max(0, entry.menuItem.price + customDelta);
                const customSummary = formatCustomText(entry.customization);

                return (
                  <div
                    key={entry.lineId}
                    className="border border-[#e6e0d5] bg-white p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex gap-3">
                        <img
                          src={entry.menuItem.imageUrl}
                          alt={entry.menuItem.name}
                          className="h-16 w-16 shrink-0 object-cover"
                        />
                        <div>
                          <h4 className="font-editorial text-base font-semibold text-[#29251f]">
                            {entry.menuItem.name}
                          </h4>
                          <p className="text-xs font-semibold text-[#c65d32]">₹{unitPrice} each</p>
                          {customSummary && (
                            <p className="mt-1 text-[11px] leading-snug text-[#77736b]">
                              {customSummary}
                            </p>
                          )}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeItem(entry.lineId)}
                        className="text-[#8a847a] hover:text-red-600"
                        aria-label="Remove item"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="mt-3 flex items-center justify-between border-t border-[#f2ede4] pt-3">
                      <div className="flex items-center border border-[#ded8cd]">
                        <button
                          type="button"
                          onClick={() => updateQuantity(entry.lineId, -1)}
                          className="px-2.5 py-1 hover:bg-[#f7f4ed]"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="px-3 text-xs font-bold">{entry.quantity}</span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(entry.lineId, 1)}
                          className="px-2.5 py-1 hover:bg-[#f7f4ed]"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                      <strong className="font-editorial text-base text-[#29251f]">
                        ₹{unitPrice * entry.quantity}
                      </strong>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {items.length > 0 && (
          <div className="border-t border-[#e6e0d5] bg-white p-6">
            <div className="flex items-center justify-between text-sm">
              <span className="text-[#77736b]">Items Subtotal</span>
              <strong className="font-editorial text-xl text-[#29251f]">₹{subtotal}</strong>
            </div>
            <p className="mt-1 text-[11px] text-[#8a847a]">
              Delivery fee &amp; coupon discounts calculated at checkout.
            </p>
            <button
              type="button"
              onClick={() => {
                setDrawerOpen(false);
                navigate('/checkout');
              }}
              className="mt-4 flex w-full items-center justify-center gap-2 bg-[#354b37] py-3.5 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-[#253627]"
            >
              Proceed to Checkout
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
