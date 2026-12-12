import { createContext, useContext, useEffect, useMemo, useState } from 'react';

const CartContext = createContext(null);
const CART_KEY = 'gkk_cart_v2';

export const ROTI_OPTIONS_MAP = {
  DEFAULT: { label: 'Default Rotis (4 pcs)', priceDelta: 0 },
  NO_ROTI: { label: 'No Roti', priceDelta: -15 },
  EXTRA_2: { label: '+2 Extra Rotis', priceDelta: 20 },
  EXTRA_4: { label: '+4 Extra Rotis', priceDelta: 38 },
};

export function getCustomizationDelta(c = {}) {
  let delta = 0;
  if (c.rotiOption && ROTI_OPTIONS_MAP[c.rotiOption]) {
    delta += ROTI_OPTIONS_MAP[c.rotiOption].priceDelta;
  }
  if (c.extraRice) delta += 30;
  if (c.extraSabzi) delta += 45;
  if (c.preference === 'Extra Desi Ghee on Roti (+₹15)') delta += 15;
  return delta;
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(() => {
    try {
      const saved = localStorage.getItem(CART_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(items));
    } catch {
      // ignore storage quota errors
    }
  }, [items]);

  const addItem = (menuItem, quantity = 1, customization = {}) => {
    const customKey = JSON.stringify(customization || {});
    setItems((prev) => {
      const idx = prev.findIndex(
        (entry) => entry.menuItem.id === menuItem.id && JSON.stringify(entry.customization || {}) === customKey
      );
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: next[idx].quantity + quantity };
        return next;
      }
      return [
        ...prev,
        {
          lineId: `${menuItem.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          menuItem,
          quantity,
          customization: customization || {},
        },
      ];
    });
    setDrawerOpen(true);
  };

  const replaceWithRepeatItems = (repeatItems) => {
    const formatted = repeatItems.map((r) => ({
      lineId: `${r.menuItem.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      menuItem: r.menuItem,
      quantity: r.quantity,
      customization: r.customization || {},
    }));
    setItems(formatted);
    setDrawerOpen(true);
  };

  const updateQuantity = (lineId, delta) => {
    setItems((prev) =>
      prev
        .map((item) => (item.lineId === lineId ? { ...item, quantity: item.quantity + delta } : item))
        .filter((item) => item.quantity > 0)
    );
  };

  const removeItem = (lineId) => {
    setItems((prev) => prev.filter((item) => item.lineId !== lineId));
  };

  const clearCart = () => setItems([]);

  const summary = useMemo(() => {
    const count = items.reduce((sum, i) => sum + i.quantity, 0);
    const subtotal = items.reduce((sum, i) => {
      const unitCustom = i.menuItem.customizable ? getCustomizationDelta(i.customization) : 0;
      return sum + Math.max(0, i.menuItem.price + unitCustom) * i.quantity;
    }, 0);
    return { count, subtotal };
  }, [items]);

  return (
    <CartContext.Provider
      value={{
        items,
        drawerOpen,
        setDrawerOpen,
        addItem,
        replaceWithRepeatItems,
        updateQuantity,
        removeItem,
        clearCart,
        count: summary.count,
        subtotal: summary.subtotal,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  return useContext(CartContext);
}
