import express from 'express';
import crypto from 'crypto';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { requireAuth } from '../middleware/auth.js';
import { buildUpiPaymentLink, generateUpiQrDataUrl } from '../services/paymentService.js';

const router = express.Router();

router.get(
  '/plans',
  asyncHandler(async (_req, res) => {
    const plans = await prisma.tiffinPlan.findMany({
      where: { isActive: true },
      orderBy: [{ durationDays: 'asc' }, { price: 'asc' }],
    });
    res.json({ plans });
  })
);

const createSubSchema = z.object({
  planId: z.string().min(1),
  startDate: z.string().min(8).max(20),
  deliveryTimeSlot: z.string().min(3).max(100),
  mealPreference: z.string().min(2).max(80),
  dietaryNotes: z.string().max(300).optional().nullable(),
  sectorId: z.string().min(1),
  deliveryAddress: z.string().trim().min(6).max(350),
  durationMultiplier: z.number().int().min(1).max(12).optional().default(1),
  paymentMethod: z.enum(['UPI_QR', 'COD']).default('UPI_QR'),
  transactionRef: z.string().trim().max(40).optional().nullable(),
});

router.post(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const data = createSubSchema.parse(req.body);

    const [plan, sector] = await Promise.all([
      prisma.tiffinPlan.findUnique({ where: { id: data.planId } }),
      prisma.deliverySector.findUnique({ where: { id: data.sectorId } }),
    ]);

    if (!plan || !plan.isActive) {
      return res.status(404).json({ error: 'Tiffin plan not found or inactive.' });
    }
    if (!sector || !sector.isEnabled) {
      return res.status(400).json({ error: 'Selected delivery sector is not currently serviceable.' });
    }

    const totalDays = plan.durationDays * data.durationMultiplier;
    const totalPrice = plan.price * data.durationMultiplier;

    const startObj = new Date(data.startDate);
    if (Number.isNaN(startObj.getTime())) {
      return res.status(400).json({ error: 'Invalid start date.' });
    }
    const endObj = new Date(startObj);
    endObj.setDate(endObj.getDate() + totalDays);
    const endDate = endObj.toISOString().slice(0, 10);

    const subNumber = `SUB-${Date.now().toString().slice(-6)}-${crypto.randomInt(100, 999)}`;

    const subscription = await prisma.subscription.create({
      data: {
        subscriptionNumber: subNumber,
        userId: req.user.id,
        planId: plan.id,
        planName: plan.name,
        frequency: plan.frequency,
        mealType: plan.mealType,
        durationDays: totalDays,
        totalPrice,
        startDate: data.startDate,
        endDate,
        deliveryTimeSlot: data.deliveryTimeSlot,
        mealPreference: data.mealPreference,
        dietaryNotes: data.dietaryNotes || null,
        sectorId: sector.id,
        sectorName: `${sector.name}, ${sector.city}`,
        deliveryAddress: data.deliveryAddress,
        status: 'ACTIVE',
        paymentMethod: data.paymentMethod,
        paymentStatus: data.transactionRef ? 'VERIFICATION_REQUESTED' : 'PAYMENT_PENDING',
        transactionRef: data.transactionRef || null,
      },
    });

    const upiLink = buildUpiPaymentLink({
      amount: totalPrice,
      orderNumber: subNumber,
      note: `Tiffin Subscription ${subNumber}`,
    });
    const upiQrDataUrl = await generateUpiQrDataUrl(upiLink);

    res.status(201).json({ subscription, upiLink, upiQrDataUrl });
  })
);

router.get(
  '/my',
  requireAuth,
  asyncHandler(async (req, res) => {
    const subscriptions = await prisma.subscription.findMany({
      where: { userId: req.user.id },
      include: { plan: true },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ subscriptions });
  })
);

const actionSchema = z.object({
  action: z.enum(['PAUSE_REQUEST', 'RESUME_REQUEST', 'CANCEL_REQUEST']),
  reason: z.string().trim().max(300).optional().nullable(),
});

router.post(
  '/:id/request',
  requireAuth,
  asyncHandler(async (req, res) => {
    const sub = await prisma.subscription.findUnique({ where: { id: req.params.id } });
    if (!sub || sub.userId !== req.user.id) {
      return res.status(404).json({ error: 'Subscription not found.' });
    }
    const data = actionSchema.parse(req.body);

    const nextStatusMap = {
      PAUSE_REQUEST: 'PAUSE_REQUESTED',
      RESUME_REQUEST: 'RESUME_REQUESTED',
      CANCEL_REQUEST: 'CANCEL_REQUESTED',
    };

    const updated = await prisma.subscription.update({
      where: { id: sub.id },
      data: {
        status: nextStatusMap[data.action],
        pauseReason: data.action === 'PAUSE_REQUEST' ? data.reason || 'Customer requested pause' : sub.pauseReason,
        cancelReason:
          data.action === 'CANCEL_REQUEST' ? data.reason || 'Customer requested cancellation' : sub.cancelReason,
      },
    });

    res.json({ subscription: updated });
  })
);

export default router;
