import express from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { ORDER_STATUSES } from '../config/env.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { requireAdmin } from '../middleware/auth.js';
import { resolveUploadedImageUrl, uploadImage } from '../middleware/upload.js';

const router = express.Router();

router.use(requireAdmin);

// 1. OVERVIEW STATS
router.get(
  '/overview',
  asyncHandler(async (_req, res) => {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const [
      totalOrders,
      todaysOrders,
      paidOrders,
      pendingPaymentOrders,
      activeSubscriptions,
      pauseCancelRequests,
      totalCustomers,
      newCustomersThisWeek,
      recentOrders,
      openEnquiries,
    ] = await Promise.all([
      prisma.order.count(),
      prisma.order.count({ where: { createdAt: { gte: startOfToday } } }),
      prisma.order.findMany({
        where: { paymentStatus: 'PAID', status: { not: 'Cancelled' } },
        select: { totalAmount: true },
      }),
      prisma.order.findMany({
        where: {
          paymentStatus: { in: ['PAYMENT_PENDING', 'VERIFICATION_REQUESTED', 'UNPAID'] },
          status: { not: 'Cancelled' },
        },
        select: { totalAmount: true },
      }),
      prisma.subscription.count({ where: { status: 'ACTIVE' } }),
      prisma.subscription.count({
        where: { status: { in: ['PAUSE_REQUESTED', 'RESUME_REQUESTED', 'CANCEL_REQUESTED'] } },
      }),
      prisma.user.count({ where: { role: 'CUSTOMER' } }),
      prisma.user.count({
        where: {
          role: 'CUSTOMER',
          createdAt: { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
        },
      }),
      prisma.order.findMany({
        take: 6,
        orderBy: { createdAt: 'desc' },
        include: { items: true },
      }),
      prisma.enquiry.count({ where: { status: 'NEW' } }),
    ]);

    const paidSubs = await prisma.subscription.findMany({
      where: { paymentStatus: 'PAID', status: { not: 'CANCELLED' } },
      select: { totalPrice: true },
    });

    const orderRevenue = paidOrders.reduce((s, o) => s + o.totalAmount, 0);
    const subscriptionRevenue = paidSubs.reduce((s, sub) => s + sub.totalPrice, 0);
    const pendingPaymentsAmount = pendingPaymentOrders.reduce((s, o) => s + o.totalAmount, 0);

    res.json({
      stats: {
        totalOrders,
        todaysOrders,
        totalRevenue: orderRevenue + subscriptionRevenue,
        orderRevenue,
        subscriptionRevenue,
        pendingPaymentsCount: pendingPaymentOrders.length,
        pendingPaymentsAmount,
        activeSubscriptions,
        pauseCancelRequests,
        totalCustomers,
        newCustomersThisWeek,
        openEnquiries,
      },
      recentOrders,
    });
  })
);

// 2. ORDER MANAGEMENT
router.get(
  '/orders',
  asyncHandler(async (req, res) => {
    const { status, paymentStatus, search } = req.query;
    const where = {};
    if (status && status !== 'ALL') where.status = String(status);
    if (paymentStatus && paymentStatus !== 'ALL') where.paymentStatus = String(paymentStatus);
    if (search && String(search).trim()) {
      const q = String(search).trim();
      where.OR = [
        { orderNumber: { contains: q } },
        { customerName: { contains: q } },
        { customerPhone: { contains: q } },
        { sectorName: { contains: q } },
        { transactionRef: { contains: q } },
      ];
    }

    const orders = await prisma.order.findMany({
      where,
      include: {
        items: true,
        statusHistory: { orderBy: { createdAt: 'asc' } },
        refunds: true,
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ orders });
  })
);

router.patch(
  '/orders/:id/status',
  asyncHandler(async (req, res) => {
    const { status, note } = z
      .object({
        status: z.enum(ORDER_STATUSES),
        note: z.string().max(300).optional().nullable(),
      })
      .parse(req.body);

    const existing = await prisma.order.findUnique({ where: { id: req.params.id } });
    if (!existing) return res.status(404).json({ error: 'Order not found.' });

    let nextDeliveryStatus = existing.deliveryStatus;
    if (status === 'Out for Delivery') nextDeliveryStatus = 'OUT_FOR_DELIVERY';
    if (status === 'Delivered') nextDeliveryStatus = 'DELIVERED';
    if (status === 'Cancelled') nextDeliveryStatus = 'CANCELLED';

    const order = await prisma.order.update({
      where: { id: existing.id },
      data: {
        status,
        deliveryStatus: nextDeliveryStatus,
        statusHistory: {
          create: {
            status,
            note: note || `Status updated to ${status} by Admin.`,
            updatedBy: req.user.email,
          },
        },
      },
      include: { items: true, statusHistory: { orderBy: { createdAt: 'asc' } } },
    });
    res.json({ order });
  })
);

router.patch(
  '/orders/:id/delivery',
  asyncHandler(async (req, res) => {
    const data = z
      .object({
        deliveryPersonnelName: z.string().trim().min(2).max(80),
        deliveryPersonnelPhone: z.string().trim().min(10).max(15),
        deliveryStatus: z.enum(['PENDING', 'ASSIGNED', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED']),
      })
      .parse(req.body);

    const order = await prisma.order.update({
      where: { id: req.params.id },
      data: {
        deliveryPersonnelName: data.deliveryPersonnelName,
        deliveryPersonnelPhone: data.deliveryPersonnelPhone,
        deliveryStatus: data.deliveryStatus,
      },
      include: { items: true, statusHistory: { orderBy: { createdAt: 'asc' } } },
    });
    res.json({ order });
  })
);

// 3. PAYMENT MANAGEMENT & REFUNDS
router.get(
  '/payments',
  asyncHandler(async (req, res) => {
    const { filter } = req.query;
    const where = {};
    if (filter && filter !== 'ALL') {
      where.paymentStatus = String(filter);
    }

    const [orders, refunds] = await Promise.all([
      prisma.order.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          orderNumber: true,
          customerName: true,
          customerPhone: true,
          totalAmount: true,
          paymentMethod: true,
          paymentStatus: true,
          transactionRef: true,
          razorpayOrderId: true,
          razorpayPaymentId: true,
          paymentVerifiedBy: true,
          paymentVerifiedAt: true,
          status: true,
          createdAt: true,
        },
      }),
      prisma.refundRecord.findMany({
        include: {
          order: { select: { orderNumber: true, customerName: true, totalAmount: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    res.json({ orders, refunds });
  })
);

router.post(
  '/payments/:orderId/verify',
  asyncHandler(async (req, res) => {
    const { action, transactionRef, note } = z
      .object({
        action: z.enum(['CONFIRM', 'MARK_FAILED']),
        transactionRef: z.string().trim().max(60).optional().nullable(),
        note: z.string().trim().max(300).optional().nullable(),
      })
      .parse(req.body);

    const existing = await prisma.order.findUnique({ where: { id: req.params.orderId } });
    if (!existing) return res.status(404).json({ error: 'Order not found.' });

    if (action === 'CONFIRM') {
      const nextStatus =
        existing.status === 'Order Received' || existing.status === 'Payment Pending'
          ? 'Payment Confirmed'
          : existing.status;

      const updated = await prisma.order.update({
        where: { id: existing.id },
        data: {
          paymentStatus: 'PAID',
          transactionRef: transactionRef || existing.transactionRef,
          status: nextStatus,
          paymentVerifiedBy: req.user.email,
          paymentVerifiedAt: new Date(),
          statusHistory: {
            create: {
              status: 'Payment Confirmed',
              note: note || `Payment verified & confirmed by Admin (${req.user.email}).`,
              updatedBy: req.user.email,
            },
          },
        },
        include: { items: true, statusHistory: { orderBy: { createdAt: 'asc' } } },
      });
      return res.json({ order: updated });
    }

    const updated = await prisma.order.update({
      where: { id: existing.id },
      data: {
        paymentStatus: 'FAILED',
        statusHistory: {
          create: {
            status: existing.status,
            note: note || 'Payment could not be verified and was marked Failed by Admin.',
            updatedBy: req.user.email,
          },
        },
      },
      include: { items: true, statusHistory: { orderBy: { createdAt: 'asc' } } },
    });
    res.json({ order: updated });
  })
);

router.post(
  '/payments/:orderId/refund',
  asyncHandler(async (req, res) => {
    const data = z
      .object({
        amount: z.number().positive(),
        reason: z.string().trim().min(3).max(300),
        referenceId: z.string().trim().max(80).optional().nullable(),
      })
      .parse(req.body);

    const order = await prisma.order.findUnique({ where: { id: req.params.orderId } });
    if (!order) return res.status(404).json({ error: 'Order not found.' });
    if (data.amount > order.totalAmount) {
      return res.status(400).json({ error: 'Refund amount cannot exceed order total.' });
    }

    const [refund, updatedOrder] = await prisma.$transaction([
      prisma.refundRecord.create({
        data: {
          orderId: order.id,
          amount: data.amount,
          reason: data.reason,
          status: 'PROCESSED',
          referenceId: data.referenceId || `REF-${Date.now().toString().slice(-6)}`,
          processedBy: req.user.email,
        },
      }),
      prisma.order.update({
        where: { id: order.id },
        data: {
          paymentStatus: 'REFUNDED',
          statusHistory: {
            create: {
              status: order.status,
              note: `Refund of ₹${data.amount} recorded (${data.reason}).`,
              updatedBy: req.user.email,
            },
          },
        },
      }),
    ]);

    res.status(201).json({ refund, order: updatedOrder });
  })
);

// 4. MENU & IMAGE MANAGEMENT
router.post(
  '/upload',
  uploadImage.single('image'),
  asyncHandler(async (req, res) => {
    if (!req.file) {
      return res.status(400).json({ error: 'Please select an image file to upload.' });
    }
    const imageUrl = await resolveUploadedImageUrl(req.file);
    res.status(201).json({ imageUrl });
  })
);

router.get(
  '/menu',
  asyncHandler(async (_req, res) => {
    const [categories, items] = await Promise.all([
      prisma.category.findMany({ orderBy: { displayOrder: 'asc' } }),
      prisma.menuItem.findMany({
        include: { category: true },
        orderBy: [{ category: { displayOrder: 'asc' } }, { name: 'asc' }],
      }),
    ]);
    res.json({ categories, items });
  })
);

const menuItemSchema = z.object({
  categoryId: z.string().min(1),
  name: z.string().trim().min(2).max(100),
  description: z.string().trim().min(5).max(400),
  price: z.number().positive().max(10000),
  imageUrl: z.string().trim().min(1),
  isVeg: z.boolean().default(true),
  isAvailable: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
  isTodaysSpecial: z.boolean().default(false),
  isBestseller: z.boolean().default(false),
  customizable: z.boolean().default(true),
  defaultRotiCount: z.number().int().min(0).max(20).default(4),
  tags: z.string().max(120).optional().nullable(),
});

router.post(
  '/menu/items',
  asyncHandler(async (req, res) => {
    const data = menuItemSchema.parse(req.body);
    const slugBase = data.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    const slug = `${slugBase}-${Date.now().toString().slice(-4)}`;

    const item = await prisma.menuItem.create({
      data: { ...data, slug },
      include: { category: true },
    });
    res.status(201).json({ item });
  })
);

router.put(
  '/menu/items/:id',
  asyncHandler(async (req, res) => {
    const data = menuItemSchema.partial().parse(req.body);
    const item = await prisma.menuItem.update({
      where: { id: req.params.id },
      data,
      include: { category: true },
    });
    res.json({ item });
  })
);

router.delete(
  '/menu/items/:id',
  asyncHandler(async (req, res) => {
    await prisma.menuItem.delete({ where: { id: req.params.id } });
    res.json({ ok: true });
  })
);

router.post(
  '/menu/categories',
  asyncHandler(async (req, res) => {
    const data = z
      .object({
        name: z.string().trim().min(2).max(60),
        description: z.string().max(200).optional().nullable(),
        displayOrder: z.number().int().optional(),
      })
      .parse(req.body);
    const slug = data.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    const category = await prisma.category.create({
      data: {
        name: data.name,
        slug,
        description: data.description || null,
        displayOrder: data.displayOrder ?? 99,
      },
    });
    res.status(201).json({ category });
  })
);

// 5. CUSTOMER & SUBSCRIPTION MANAGEMENT
router.get(
  '/customers',
  asyncHandler(async (_req, res) => {
    const customers = await prisma.user.findMany({
      where: { role: 'CUSTOMER' },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        dietaryPreference: true,
        referralCode: true,
        rewardPoints: true,
        createdAt: true,
        orders: {
          select: { id: true, orderNumber: true, totalAmount: true, status: true, paymentStatus: true, createdAt: true },
          orderBy: { createdAt: 'desc' },
        },
        subscriptions: {
          select: { id: true, subscriptionNumber: true, planName: true, status: true, totalPrice: true, paymentStatus: true },
          orderBy: { createdAt: 'desc' },
        },
        addresses: true,
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ customers });
  })
);

router.get(
  '/subscriptions',
  asyncHandler(async (_req, res) => {
    const subscriptions = await prisma.subscription.findMany({
      include: {
        user: { select: { id: true, name: true, email: true, phone: true } },
        plan: true,
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ subscriptions });
  })
);

router.patch(
  '/subscriptions/:id',
  asyncHandler(async (req, res) => {
    const data = z
      .object({
        status: z
          .enum([
            'ACTIVE',
            'PAUSED',
            'PAUSE_REQUESTED',
            'RESUME_REQUESTED',
            'CANCEL_REQUESTED',
            'CANCELLED',
            'COMPLETED',
          ])
          .optional(),
        paymentStatus: z.enum(['PAYMENT_PENDING', 'VERIFICATION_REQUESTED', 'PAID', 'FAILED']).optional(),
        adminNote: z.string().max(300).optional().nullable(),
      })
      .parse(req.body);

    const subscription = await prisma.subscription.update({
      where: { id: req.params.id },
      data,
      include: {
        user: { select: { id: true, name: true, email: true, phone: true } },
      },
    });
    res.json({ subscription });
  })
);

// 6. DELIVERY SECTORS & SLOTS MANAGEMENT
router.get(
  '/delivery/sectors',
  asyncHandler(async (_req, res) => {
    const sectors = await prisma.deliverySector.findMany({
      orderBy: [{ city: 'asc' }, { name: 'asc' }],
    });
    res.json({ sectors });
  })
);

const sectorSchema = z.object({
  city: z.enum(['Greater Noida', 'Noida']),
  name: z.string().trim().min(2).max(80),
  deliveryCharge: z.number().nonnegative().max(500),
  minOrderAmount: z.number().nonnegative().max(5000),
  estimatedTime: z.string().trim().min(2).max(50),
  isEnabled: z.boolean().default(false),
  deliveryStatus: z.enum(['ACTIVE', 'BUSY', 'PAUSED']).default('ACTIVE'),
  defaultPersonnelName: z.string().trim().max(80).optional().nullable(),
  defaultPersonnelPhone: z.string().trim().max(20).optional().nullable(),
});

router.post(
  '/delivery/sectors',
  asyncHandler(async (req, res) => {
    const data = sectorSchema.parse(req.body);
    const sector = await prisma.deliverySector.create({ data });
    res.status(201).json({ sector });
  })
);

router.put(
  '/delivery/sectors/:id',
  asyncHandler(async (req, res) => {
    const data = sectorSchema.partial().parse(req.body);
    const sector = await prisma.deliverySector.update({
      where: { id: req.params.id },
      data,
    });
    res.json({ sector });
  })
);

router.get(
  '/delivery/slots',
  asyncHandler(async (_req, res) => {
    const slots = await prisma.deliverySlot.findMany({ orderBy: { startTime: 'asc' } });
    res.json({ slots });
  })
);

router.post(
  '/delivery/slots',
  asyncHandler(async (req, res) => {
    const data = z
      .object({
        label: z.string().trim().min(3).max(80),
        mealType: z.enum(['BREAKFAST', 'LUNCH', 'DINNER']),
        startTime: z.string().min(3).max(20),
        endTime: z.string().min(3).max(20),
        cutoffTime: z.string().min(3).max(20),
        isActive: z.boolean().default(true),
      })
      .parse(req.body);

    const slot = await prisma.deliverySlot.create({ data });
    res.status(201).json({ slot });
  })
);

router.patch(
  '/delivery/slots/:id',
  asyncHandler(async (req, res) => {
    const data = z
      .object({
        isActive: z.boolean().optional(),
        label: z.string().min(3).max(80).optional(),
        cutoffTime: z.string().min(3).max(20).optional(),
      })
      .parse(req.body);
    const slot = await prisma.deliverySlot.update({
      where: { id: req.params.id },
      data,
    });
    res.json({ slot });
  })
);

// 7. OFFERS, REVIEWS, ENQUIRIES, WHATSAPP LOGS
router.get(
  '/coupons',
  asyncHandler(async (_req, res) => {
    const coupons = await prisma.coupon.findMany({ orderBy: { validUntil: 'desc' } });
    res.json({ coupons });
  })
);

router.post(
  '/coupons',
  asyncHandler(async (req, res) => {
    const data = z
      .object({
        code: z.string().trim().min(3).max(25).transform((s) => s.toUpperCase()),
        title: z.string().trim().min(3).max(80),
        description: z.string().trim().min(3).max(200),
        offerType: z.enum(['FIRST_ORDER', 'COUPON', 'REPEAT_CUSTOMER', 'FESTIVAL', 'REFERRAL']),
        discountType: z.enum(['PERCENT', 'FLAT']),
        discountValue: z.number().positive(),
        minOrderAmount: z.number().nonnegative().default(0),
        maxDiscount: z.number().positive().optional().nullable(),
        isActive: z.boolean().default(true),
        validUntil: z.string(),
      })
      .parse(req.body);

    const coupon = await prisma.coupon.create({
      data: {
        ...data,
        validUntil: new Date(data.validUntil),
      },
    });
    res.status(201).json({ coupon });
  })
);

router.patch(
  '/coupons/:id',
  asyncHandler(async (req, res) => {
    const { isActive } = z.object({ isActive: z.boolean() }).parse(req.body);
    const coupon = await prisma.coupon.update({
      where: { id: req.params.id },
      data: { isActive },
    });
    res.json({ coupon });
  })
);

router.get(
  '/notifications',
  asyncHandler(async (_req, res) => {
    const [logs, enquiries] = await Promise.all([
      prisma.notificationLog.findMany({
        include: { order: { select: { orderNumber: true, customerName: true } } },
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
      prisma.enquiry.findMany({ orderBy: { createdAt: 'desc' }, take: 50 }),
    ]);
    res.json({ logs, enquiries });
  })
);

router.patch(
  '/enquiries/:id',
  asyncHandler(async (req, res) => {
    const { status } = z.object({ status: z.enum(['NEW', 'CONTACTED', 'CONVERTED']) }).parse(req.body);
    const enquiry = await prisma.enquiry.update({
      where: { id: req.params.id },
      data: { status },
    });
    res.json({ enquiry });
  })
);

// 8. REPORTS & ANALYTICS
router.get(
  '/analytics',
  asyncHandler(async (_req, res) => {
    const [orders, orderItems, customers, subscriptions] = await Promise.all([
      prisma.order.findMany({
        where: { status: { not: 'Cancelled' } },
        select: { id: true, totalAmount: true, paymentStatus: true, createdAt: true },
        orderBy: { createdAt: 'asc' },
      }),
      prisma.orderItem.findMany({
        where: { order: { status: { not: 'Cancelled' } } },
        select: { itemName: true, quantity: true, lineTotal: true },
      }),
      prisma.user.findMany({
        where: { role: 'CUSTOMER' },
        select: { createdAt: true },
        orderBy: { createdAt: 'asc' },
      }),
      prisma.subscription.findMany({
        where: { status: { not: 'CANCELLED' } },
        select: { totalPrice: true, paymentStatus: true, frequency: true, createdAt: true },
      }),
    ]);

    // Daily sales (last 14 days)
    const dailyMap = new Map();
    for (let i = 13; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      dailyMap.set(key, { date: key, revenue: 0, orders: 0 });
    }
    for (const o of orders) {
      const key = o.createdAt.toISOString().slice(0, 10);
      if (dailyMap.has(key)) {
        const entry = dailyMap.get(key);
        entry.orders += 1;
        if (o.paymentStatus === 'PAID') entry.revenue += o.totalAmount;
      }
    }

    // Weekly sales (last 8 weeks)
    const weeklyMap = new Map();
    for (const o of orders) {
      const d = new Date(o.createdAt);
      const weekStart = new Date(d);
      weekStart.setDate(d.getDate() - d.getDay());
      const key = weekStart.toISOString().slice(0, 10);
      if (!weeklyMap.has(key)) weeklyMap.set(key, { weekOf: key, revenue: 0, orders: 0 });
      const w = weeklyMap.get(key);
      w.orders += 1;
      if (o.paymentStatus === 'PAID') w.revenue += o.totalAmount;
    }

    // Monthly revenue
    const monthlyMap = new Map();
    for (const o of orders) {
      const key = o.createdAt.toISOString().slice(0, 7);
      if (!monthlyMap.has(key)) monthlyMap.set(key, { month: key, revenue: 0, orders: 0 });
      const m = monthlyMap.get(key);
      m.orders += 1;
      if (o.paymentStatus === 'PAID') m.revenue += o.totalAmount;
    }

    // Bestselling items
    const itemStatsMap = new Map();
    for (const oi of orderItems) {
      if (!itemStatsMap.has(oi.itemName)) {
        itemStatsMap.set(oi.itemName, { itemName: oi.itemName, quantitySold: 0, revenue: 0 });
      }
      const stat = itemStatsMap.get(oi.itemName);
      stat.quantitySold += oi.quantity;
      stat.revenue += oi.lineTotal;
    }
    const bestsellingFood = Array.from(itemStatsMap.values())
      .sort((a, b) => b.quantitySold - a.quantitySold)
      .slice(0, 8);

    // Customer growth by month
    const customerGrowthMap = new Map();
    for (const c of customers) {
      const key = c.createdAt.toISOString().slice(0, 7);
      customerGrowthMap.set(key, (customerGrowthMap.get(key) || 0) + 1);
    }
    const customerGrowth = Array.from(customerGrowthMap.entries()).map(([month, count]) => ({
      month,
      newCustomers: count,
    }));

    // Subscription revenue breakdown
    const subscriptionBreakdown = subscriptions.reduce(
      (acc, s) => {
        if (s.paymentStatus === 'PAID') acc.paidRevenue += s.totalPrice;
        else acc.pendingRevenue += s.totalPrice;
        acc.totalCount += 1;
        return acc;
      },
      { paidRevenue: 0, pendingRevenue: 0, totalCount: 0 }
    );

    res.json({
      dailySales: Array.from(dailyMap.values()),
      weeklySales: Array.from(weeklyMap.values()).slice(-8),
      monthlyRevenue: Array.from(monthlyMap.values()),
      bestsellingFood,
      customerGrowth,
      subscriptionBreakdown,
    });
  })
);

// 9. KITCHEN WORKERS (HOME CHEFS & COOKS) MANAGEMENT
const workerSchema = z.object({
  name: z.string().trim().min(2).max(100),
  role: z.string().trim().min(2).max(100).default('Home Chef / Cook'),
  phone: z.string().trim().min(10).max(20),
  whatsapp: z.string().trim().max(20).optional().nullable(),
  address: z.string().trim().min(3).max(250),
  locality: z.string().trim().min(2).max(100),
  city: z.enum(['Greater Noida', 'Noida']).default('Greater Noida'),
  latitude: z.number().optional().nullable(),
  longitude: z.number().optional().nullable(),
  specialty: z.string().trim().min(2).max(150).default('North Indian Home Thali & Phulka'),
  experienceYrs: z.number().min(0).max(50).default(3),
  dailyCapacity: z.number().min(1).max(500).default(30),
  shift: z.string().trim().min(2).max(50).default('Morning & Evening'),
  isAvailable: z.boolean().default(true),
  rating: z.number().min(1).max(5).default(4.9),
  bio: z.string().trim().max(500).optional().nullable(),
  photoUrl: z.string().trim().optional().nullable(),
});

router.get(
  '/workers',
  asyncHandler(async (_req, res) => {
    const workers = await prisma.kitchenWorker.findMany({
      orderBy: [{ isAvailable: 'desc' }, { createdAt: 'desc' }],
    });
    res.json({ workers });
  })
);

router.post(
  '/workers',
  asyncHandler(async (req, res) => {
    const data = workerSchema.parse(req.body);
    const worker = await prisma.kitchenWorker.create({ data });
    res.status(201).json({ worker });
  })
);

router.put(
  '/workers/:id',
  asyncHandler(async (req, res) => {
    const data = workerSchema.partial().parse(req.body);
    const worker = await prisma.kitchenWorker.update({
      where: { id: req.params.id },
      data,
    });
    res.json({ worker });
  })
);

router.delete(
  '/workers/:id',
  asyncHandler(async (req, res) => {
    await prisma.kitchenWorker.delete({ where: { id: req.params.id } });
    res.json({ ok: true });
  })
);

// 10. WEBSITE CONTROL & KITCHEN LOCATION SETTINGS
router.get(
  '/settings',
  asyncHandler(async (_req, res) => {
    let setting = await prisma.websiteSetting.findUnique({ where: { id: 'singleton' } });
    if (!setting) {
      setting = await prisma.websiteSetting.create({
        data: { id: 'singleton' },
      });
    }
    res.json({ setting });
  })
);

const settingSchema = z.object({
  kitchenName: z.string().trim().min(2).max(100).optional(),
  kitchenAddress: z.string().trim().min(5).max(250).optional(),
  kitchenCity: z.string().trim().min(2).max(100).optional(),
  kitchenLat: z.number().optional(),
  kitchenLng: z.number().optional(),
  kitchenStatus: z.enum(['OPEN', 'BUSY', 'CLOSED']).optional(),
  bannerNotice: z.string().trim().max(300).optional(),
  isBannerActive: z.boolean().optional(),
  minDeliveryTime: z.string().trim().max(50).optional(),
  emergencyNotice: z.string().trim().max(300).optional().nullable(),
});

router.put(
  '/settings',
  asyncHandler(async (req, res) => {
    const data = settingSchema.parse(req.body);
    const setting = await prisma.websiteSetting.upsert({
      where: { id: 'singleton' },
      create: { id: 'singleton', ...data },
      update: data,
    });
    res.json({ setting });
  })
);

export default router;
