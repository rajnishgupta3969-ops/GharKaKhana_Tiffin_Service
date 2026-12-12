import { prisma } from '../config/prisma.js';

export const ROTI_OPTIONS = {
  DEFAULT: { label: 'Default Rotis (4 pcs)', priceDelta: 0 },
  NO_ROTI: { label: 'No Roti', priceDelta: -15 },
  EXTRA_2: { label: '+2 Extra Rotis', priceDelta: 20 },
  EXTRA_4: { label: '+4 Extra Rotis', priceDelta: 38 },
};

export const SPICE_LEVELS = ['Mild (Home-style)', 'Medium', 'Spicy'];
export const FOOD_PREFERENCES = [
  'Regular Home-style',
  'Less Oil & Light',
  'Jain (No Onion, No Garlic)',
  'Extra Desi Ghee on Roti (+₹15)',
];

export function calculateCustomizationCost(customization = {}) {
  let cost = 0;
  const rotiOpt = ROTI_OPTIONS[customization.rotiOption];
  if (rotiOpt) cost += rotiOpt.priceDelta;
  if (customization.extraRice) cost += 30;
  if (customization.extraSabzi) cost += 45;
  if (customization.preference === 'Extra Desi Ghee on Roti (+₹15)') cost += 15;
  return cost;
}

export async function validateCouponOrReferral({
  userId,
  subtotalAfterCustomizations,
  couponCode,
  referralCode,
}) {
  let discountAmount = 0;
  let appliedCoupon = null;
  let appliedReferral = null;

  if (couponCode && couponCode.trim()) {
    const normalized = couponCode.trim().toUpperCase();
    const coupon = await prisma.coupon.findUnique({ where: { code: normalized } });
    if (!coupon || !coupon.isActive) {
      const err = new Error('Coupon code is invalid or inactive.');
      err.statusCode = 400;
      throw err;
    }
    const now = new Date();
    if (now < coupon.validFrom || now > coupon.validUntil) {
      const err = new Error('This coupon code has expired.');
      err.statusCode = 400;
      throw err;
    }
    if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) {
      const err = new Error('This coupon has reached its usage limit.');
      err.statusCode = 400;
      throw err;
    }
    if (subtotalAfterCustomizations < coupon.minOrderAmount) {
      const err = new Error(`Minimum order amount of ₹${coupon.minOrderAmount} required for ${coupon.code}.`);
      err.statusCode = 400;
      throw err;
    }

    if (coupon.offerType === 'FIRST_ORDER') {
      const priorOrders = await prisma.order.count({
        where: { userId, status: { not: 'Cancelled' } },
      });
      if (priorOrders > 0) {
        const err = new Error(`${coupon.code} is valid only on your first order.`);
        err.statusCode = 400;
        throw err;
      }
    }

    if (coupon.offerType === 'REPEAT_CUSTOMER') {
      const completedOrders = await prisma.order.count({
        where: { userId, status: 'Delivered' },
      });
      if (completedOrders < 1) {
        const err = new Error(`${coupon.code} is unlocked after your first delivered order.`);
        err.statusCode = 400;
        throw err;
      }
    }

    let rawDiscount =
      coupon.discountType === 'PERCENT'
        ? (subtotalAfterCustomizations * coupon.discountValue) / 100
        : coupon.discountValue;

    if (coupon.maxDiscount && rawDiscount > coupon.maxDiscount) {
      rawDiscount = coupon.maxDiscount;
    }
    discountAmount = Math.round(Math.min(rawDiscount, subtotalAfterCustomizations));
    appliedCoupon = coupon.code;
  } else if (referralCode && referralCode.trim()) {
    const normalizedRef = referralCode.trim().toUpperCase();
    const referrer = await prisma.user.findUnique({ where: { referralCode: normalizedRef } });
    if (!referrer || referrer.id === userId) {
      const err = new Error('Invalid referral code.');
      err.statusCode = 400;
      throw err;
    }
    const priorOrders = await prisma.order.count({
      where: { userId, status: { not: 'Cancelled' } },
    });
    if (priorOrders > 0) {
      const err = new Error('Referral codes can only be applied on your first order.');
      err.statusCode = 400;
      throw err;
    }
    if (subtotalAfterCustomizations < 149) {
      const err = new Error('Minimum order of ₹149 required to apply a referral reward.');
      err.statusCode = 400;
      throw err;
    }
    discountAmount = 30;
    appliedReferral = referrer.referralCode;
  }

  return { discountAmount, appliedCoupon, appliedReferral };
}

export async function buildOrderQuote({
  userId,
  items,
  sectorId,
  couponCode,
  referralCode,
}) {
  if (!Array.isArray(items) || items.length === 0) {
    const err = new Error('Your cart is empty.');
    err.statusCode = 400;
    throw err;
  }

  const sector = await prisma.deliverySector.findUnique({ where: { id: sectorId } });
  if (!sector || !sector.isEnabled) {
    const err = new Error('Selected delivery sector is not currently serviceable.');
    err.statusCode = 400;
    throw err;
  }
  if (sector.deliveryStatus === 'PAUSED') {
    const err = new Error(`Deliveries to ${sector.name} are temporarily paused.`);
    err.statusCode = 400;
    throw err;
  }

  const menuIds = items.map((i) => i.menuItemId);
  const dbItems = await prisma.menuItem.findMany({
    where: { id: { in: menuIds } },
  });
  const menuMap = new Map(dbItems.map((m) => [m.id, m]));

  let subtotal = 0;
  let customizationTotal = 0;
  const resolvedItems = [];

  for (const cartItem of items) {
    const dbItem = menuMap.get(cartItem.menuItemId);
    if (!dbItem) {
      const err = new Error('One or more items in your cart no longer exist.');
      err.statusCode = 400;
      throw err;
    }
    if (!dbItem.isAvailable) {
      const err = new Error(`${dbItem.name} is currently unavailable.`);
      err.statusCode = 400;
      throw err;
    }
    const qty = Number(cartItem.quantity);
    if (!Number.isInteger(qty) || qty < 1 || qty > 50) {
      const err = new Error(`Invalid quantity for ${dbItem.name}.`);
      err.statusCode = 400;
      throw err;
    }

    const customObj = dbItem.customizable ? cartItem.customization || {} : {};
    const customPerUnit = dbItem.customizable ? calculateCustomizationCost(customObj) : 0;
    const baseLine = dbItem.price * qty;
    const customLine = customPerUnit * qty;
    const lineTotal = Math.max(0, baseLine + customLine);

    subtotal += baseLine;
    customizationTotal += customLine;

    resolvedItems.push({
      menuItemId: dbItem.id,
      itemName: dbItem.name,
      unitPrice: dbItem.price,
      quantity: qty,
      customizationJson: JSON.stringify(customObj),
      customizationPrice: customPerUnit,
      lineTotal,
    });
  }

  const itemsTotal = Math.max(0, subtotal + customizationTotal);
  if (itemsTotal < sector.minOrderAmount) {
    const err = new Error(
      `Minimum order amount for ${sector.name} is ₹${sector.minOrderAmount}. Add ₹${sector.minOrderAmount - itemsTotal} more.`
    );
    err.statusCode = 400;
    throw err;
  }

  const { discountAmount, appliedCoupon, appliedReferral } = await validateCouponOrReferral({
    userId,
    subtotalAfterCustomizations: itemsTotal,
    couponCode,
    referralCode,
  });

  const deliveryCharge = sector.deliveryCharge;
  const totalAmount = Math.max(0, itemsTotal - discountAmount + deliveryCharge);

  return {
    sector,
    resolvedItems,
    subtotal,
    customizationTotal,
    deliveryCharge,
    discountAmount,
    appliedCoupon,
    appliedReferral,
    totalAmount,
  };
}
