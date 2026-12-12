import express from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { requireAuth } from '../middleware/auth.js';
import { validateCouponOrReferral } from '../services/pricingService.js';

const router = express.Router();

router.get(
  '/',
  asyncHandler(async (_req, res) => {
    const now = new Date();
    const coupons = await prisma.coupon.findMany({
      where: {
        isActive: true,
        validFrom: { lte: now },
        validUntil: { gte: now },
      },
      orderBy: { offerType: 'asc' },
    });
    res.json({ coupons });
  })
);

const validateOfferSchema = z.object({
  subtotal: z.number().nonnegative(),
  couponCode: z.string().optional().nullable(),
  referralCode: z.string().optional().nullable(),
});

router.post(
  '/validate',
  requireAuth,
  asyncHandler(async (req, res) => {
    const data = validateOfferSchema.parse(req.body);
    const result = await validateCouponOrReferral({
      userId: req.user.id,
      subtotalAfterCustomizations: data.subtotal,
      couponCode: data.couponCode,
      referralCode: data.referralCode,
    });
    res.json(result);
  })
);

export default router;
