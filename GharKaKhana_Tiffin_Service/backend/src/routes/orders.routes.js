import express from 'express';
import crypto from 'crypto';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { requireAuth } from '../middleware/auth.js';
import { buildOrderQuote } from '../services/pricingService.js';
import { buildUpiPaymentLink, generateUpiQrDataUrl, getPaymentCapabilities } from '../services/paymentService.js';
import { dispatchBusinessWhatsAppNotification } from '../services/whatsappService.js';

const router = express.Router();

const customizationSchema = z
  .object({
    rotiOption: z.enum(['DEFAULT', 'NO_ROTI', 'EXTRA_2', 'EXTRA_4']).optional(),
    extraRice: z.boolean().optional(),
    extraSabzi: z.boolean().optional(),
    spiceLevel: z.string().max(40).optional(),
    preference: z.string().max(80).optional(),
    instructions: z.string().max(250).optional(),
  })
  .optional();

const quoteSchema = z.object({
  items: z
    .array(
      z.object({
        menuItemId: z.string().min(1),
        quantity: z.number().int().min(1).max(50),
        customization: customizationSchema,
      })
    )
    .min(1),
  sectorId: z.string().min(1),
  couponCode: z.string().optional().nullable(),
  referralCode: z.string().optional().nullable(),
});

const createOrderSchema = quoteSchema.extend({
  idempotencyKey: z.string().min(8).max(100),
  customerName: z.string().trim().min(2).max(80),
  customerPhone: z.string().trim().min(10).max(15),
  deliveryAddress: z.string().trim().min(6).max(350),
  deliveryDate: z.string().trim().min(4).max(30),
  deliverySlotLabel: z.string().trim().min(3).max(100),
  paymentMethod: z.enum(['UPI_QR', 'RAZORPAY', 'COD']),
  specialInstructions: z.string().trim().max(400).optional().nullable(),
});

function generateOrderNumber() {
  const d = new Date();
  const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(
    d.getDate()
  ).padStart(2, '0')}`;
  const rand = crypto.randomInt(1000, 9999);
  return `GKK-${ymd}-${rand}`;
}

router.post(
  '/quote',
  requireAuth,
  asyncHandler(async (req, res) => {
    const data = quoteSchema.parse(req.body);
    const quote = await buildOrderQuote({
      userId: req.user.id,
      items: data.items,
      sectorId: data.sectorId,
      couponCode: data.couponCode,
      referralCode: data.referralCode,
    });
    res.json({
      subtotal: quote.subtotal,
      customizationTotal: quote.customizationTotal,
      deliveryCharge: quote.deliveryCharge,
      discountAmount: quote.discountAmount,
      appliedCoupon: quote.appliedCoupon,
      appliedReferral: quote.appliedReferral,
      totalAmount: quote.totalAmount,
      sector: quote.sector,
      items: quote.resolvedItems,
    });
  })
);

router.post(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const data = createOrderSchema.parse(req.body);

    // Prevent duplicate order submission via idempotency key
    const existingOrder = await prisma.order.findUnique({
      where: { idempotencyKey: data.idempotencyKey },
      include: { items: true, statusHistory: { orderBy: { createdAt: 'asc' } } },
    });
    if (existingOrder) {
      if (existingOrder.userId !== req.user.id) {
        return res.status(409).json({ error: 'Duplicate idempotency key.' });
      }
      const qrDataUrl = existingOrder.upiLink ? await generateUpiQrDataUrl(existingOrder.upiLink) : null;
      return res.status(200).json({
        order: existingOrder,
        upiQrDataUrl: qrDataUrl,
        paymentCapabilities: getPaymentCapabilities(),
        deduplicated: true,
      });
    }

    const quote = await buildOrderQuote({
      userId: req.user.id,
      items: data.items,
      sectorId: data.sectorId,
      couponCode: data.couponCode,
      referralCode: data.referralCode,
    });

    let orderNumber = generateOrderNumber();
    while (await prisma.order.findUnique({ where: { orderNumber } })) {
      orderNumber = generateOrderNumber();
    }

    const upiLink = buildUpiPaymentLink({
      amount: quote.totalAmount,
      orderNumber,
      note: `Ghar Ka Khana Order ${orderNumber}`,
    });

    const initialStatus = data.paymentMethod === 'COD' ? 'Order Received' : 'Payment Pending';
    const initialPaymentStatus = 'PAYMENT_PENDING';

    const order = await prisma.$transaction(async (tx) => {
      const created = await tx.order.create({
        data: {
          orderNumber,
          idempotencyKey: data.idempotencyKey,
          userId: req.user.id,
          customerName: data.customerName,
          customerPhone: data.customerPhone,
          customerEmail: req.user.email,
          sectorId: quote.sector.id,
          sectorName: quote.sector.name,
          city: quote.sector.city,
          deliveryAddress: data.deliveryAddress,
          deliveryDate: data.deliveryDate,
          deliverySlotLabel: data.deliverySlotLabel,
          deliveryPersonnelName: quote.sector.defaultPersonnelName || null,
          deliveryPersonnelPhone: quote.sector.defaultPersonnelPhone || null,
          deliveryStatus: 'PENDING',
          status: initialStatus,
          subtotal: quote.subtotal,
          customizationTotal: quote.customizationTotal,
          deliveryCharge: quote.deliveryCharge,
          discountAmount: quote.discountAmount,
          couponCode: quote.appliedCoupon,
          referralCodeUsed: quote.appliedReferral,
          totalAmount: quote.totalAmount,
          paymentMethod: data.paymentMethod,
          paymentStatus: initialPaymentStatus,
          upiLink,
          specialInstructions: data.specialInstructions || null,
          items: {
            create: quote.resolvedItems,
          },
          statusHistory: {
            create:
              data.paymentMethod === 'COD'
                ? [
                    {
                      status: 'Order Received',
                      note: 'Order placed with Cash on Delivery.',
                      updatedBy: req.user.email,
                    },
                  ]
                : [
                    {
                      status: 'Order Received',
                      note: 'Order received by kitchen.',
                      updatedBy: req.user.email,
                    },
                    {
                      status: 'Payment Pending',
                      note: `Awaiting ${data.paymentMethod === 'RAZORPAY' ? 'Razorpay' : 'UPI'} payment confirmation.`,
                      updatedBy: 'SYSTEM',
                    },
                  ],
          },
        },
        include: {
          items: true,
          statusHistory: { orderBy: { createdAt: 'asc' } },
        },
      });

      if (quote.appliedCoupon) {
        await tx.coupon.update({
          where: { code: quote.appliedCoupon },
          data: { usedCount: { increment: 1 } },
        });
      }

      if (quote.appliedReferral) {
        await tx.user.update({
          where: { referralCode: quote.appliedReferral },
          data: { rewardPoints: { increment: 50 } },
        });
      }

      return created;
    });

    const [upiQrDataUrl, whatsappNotification] = await Promise.all([
      generateUpiQrDataUrl(upiLink),
      dispatchBusinessWhatsAppNotification({ order, items: order.items }),
    ]);

    res.status(201).json({
      order,
      upiQrDataUrl,
      paymentCapabilities: getPaymentCapabilities(),
      whatsappNotification,
    });
  })
);

router.get(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const orders = await prisma.order.findMany({
      where: { userId: req.user.id },
      include: {
        items: true,
        statusHistory: { orderBy: { createdAt: 'asc' } },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ orders });
  })
);

router.get(
  '/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    const order = await prisma.order.findFirst({
      where: {
        OR: [{ id: req.params.id }, { orderNumber: req.params.id }],
      },
      include: {
        items: true,
        statusHistory: { orderBy: { createdAt: 'asc' } },
        refunds: true,
      },
    });
    if (!order || (order.userId !== req.user.id && req.user.role !== 'ADMIN')) {
      return res.status(404).json({ error: 'Order not found.' });
    }

    const upiQrDataUrl = order.upiLink ? await generateUpiQrDataUrl(order.upiLink) : null;
    res.json({
      order,
      upiQrDataUrl,
      paymentCapabilities: getPaymentCapabilities(),
    });
  })
);

router.post(
  '/:id/repeat',
  requireAuth,
  asyncHandler(async (req, res) => {
    const order = await prisma.order.findUnique({
      where: { id: req.params.id },
      include: { items: true },
    });
    if (!order || order.userId !== req.user.id) {
      return res.status(404).json({ error: 'Order not found.' });
    }

    const menuIds = order.items.map((i) => i.menuItemId).filter(Boolean);
    const dbItems = await prisma.menuItem.findMany({
      where: { id: { in: menuIds }, isAvailable: true },
      include: { category: true },
    });
    const map = new Map(dbItems.map((m) => [m.id, m]));

    const cartItems = [];
    const unavailableItems = [];

    for (const oldItem of order.items) {
      const current = oldItem.menuItemId ? map.get(oldItem.menuItemId) : null;
      if (!current) {
        unavailableItems.push(oldItem.itemName);
        continue;
      }
      let customization = {};
      if (oldItem.customizationJson) {
        try {
          customization = JSON.parse(oldItem.customizationJson);
        } catch {
          customization = {};
        }
      }
      cartItems.push({
        menuItem: current,
        quantity: oldItem.quantity,
        customization,
      });
    }

    res.json({ cartItems, unavailableItems });
  })
);

export default router;
