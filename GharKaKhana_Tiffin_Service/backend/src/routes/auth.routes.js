import express from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { clearAuthCookie, requireAuth, setAuthCookie, signAuthToken } from '../middleware/auth.js';

const router = express.Router();

function generateReferralCode(name) {
  const prefix = name
    .replace(/[^a-zA-Z]/g, '')
    .toUpperCase()
    .slice(0, 4)
    .padEnd(4, 'G');
  const suffix = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `${prefix}${suffix}`;
}

const registerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().toLowerCase(),
  phone: z.string().trim().min(10).max(15),
  password: z.string().min(6).max(100),
  dietaryPreference: z.string().trim().max(80).optional(),
  referredByCode: z.string().trim().max(20).optional(),
});

const loginSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(1),
});

const profileSchema = z.object({
  name: z.string().trim().min(2).max(80),
  phone: z.string().trim().min(10).max(15),
  dietaryPreference: z.string().trim().max(80).optional(),
});

const addressSchema = z.object({
  label: z.string().trim().min(1).max(40),
  fullAddress: z.string().trim().min(5).max(300),
  landmark: z.string().trim().max(120).optional().nullable(),
  sectorId: z.string().min(1),
  pincode: z.string().trim().max(10).optional().nullable(),
  isDefault: z.boolean().optional(),
});

router.post(
  '/register',
  asyncHandler(async (req, res) => {
    const data = registerSchema.parse(req.body);
    const existing = await prisma.user.findUnique({ where: { email: data.email } });
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    let validReferrer = null;
    if (data.referredByCode) {
      validReferrer = await prisma.user.findUnique({
        where: { referralCode: data.referredByCode.toUpperCase() },
      });
    }

    const passwordHash = await bcrypt.hash(data.password, 12);
    let referralCode = generateReferralCode(data.name);
    while (await prisma.user.findUnique({ where: { referralCode } })) {
      referralCode = generateReferralCode(data.name);
    }

    const user = await prisma.user.create({
      data: {
        name: data.name,
        email: data.email,
        phone: data.phone,
        passwordHash,
        role: 'CUSTOMER',
        dietaryPreference: data.dietaryPreference || 'Regular Home-style',
        referralCode,
        referredByCode: validReferrer ? validReferrer.referralCode : null,
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        dietaryPreference: true,
        referralCode: true,
        rewardPoints: true,
        createdAt: true,
      },
    });

    const token = signAuthToken(user);
    setAuthCookie(res, token);
    res.status(201).json({ user });
  })
);

router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const data = loginSchema.parse(req.body);
    const user = await prisma.user.findUnique({ where: { email: data.email } });
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }
    const ok = await bcrypt.compare(data.password, user.passwordHash);
    if (!ok) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const token = signAuthToken(user);
    setAuthCookie(res, token);

    const safeUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      dietaryPreference: user.dietaryPreference,
      referralCode: user.referralCode,
      rewardPoints: user.rewardPoints,
      createdAt: user.createdAt,
    };
    res.json({ user: safeUser });
  })
);

router.post(
  '/admin-login',
  asyncHandler(async (req, res) => {
    const data = loginSchema.parse(req.body);
    const user = await prisma.user.findUnique({ where: { email: data.email } });
    if (!user || user.role !== 'ADMIN') {
      return res.status(401).json({ error: 'Invalid admin credentials.' });
    }
    const ok = await bcrypt.compare(data.password, user.passwordHash);
    if (!ok) {
      return res.status(401).json({ error: 'Invalid admin credentials.' });
    }

    const token = signAuthToken(user);
    setAuthCookie(res, token);

    res.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
      },
    });
  })
);

router.post('/logout', (_req, res) => {
  clearAuthCookie(res);
  res.json({ ok: true });
});

router.get(
  '/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    const addresses = await prisma.address.findMany({
      where: { userId: req.user.id },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
    });
    res.json({ user: req.user, addresses });
  })
);

router.put(
  '/profile',
  requireAuth,
  asyncHandler(async (req, res) => {
    const data = profileSchema.parse(req.body);
    const updated = await prisma.user.update({
      where: { id: req.user.id },
      data: {
        name: data.name,
        phone: data.phone,
        dietaryPreference: data.dietaryPreference || req.user.dietaryPreference,
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        dietaryPreference: true,
        referralCode: true,
        rewardPoints: true,
        createdAt: true,
      },
    });
    res.json({ user: updated });
  })
);

router.get(
  '/addresses',
  requireAuth,
  asyncHandler(async (req, res) => {
    const addresses = await prisma.address.findMany({
      where: { userId: req.user.id },
      include: { sector: true },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
    });
    res.json({ addresses });
  })
);

router.post(
  '/addresses',
  requireAuth,
  asyncHandler(async (req, res) => {
    const data = addressSchema.parse(req.body);
    const sector = await prisma.deliverySector.findUnique({ where: { id: data.sectorId } });
    if (!sector || !sector.isEnabled) {
      return res.status(400).json({ error: 'Selected sector is not currently serviceable.' });
    }

    if (data.isDefault) {
      await prisma.address.updateMany({
        where: { userId: req.user.id },
        data: { isDefault: false },
      });
    }

    const address = await prisma.address.create({
      data: {
        userId: req.user.id,
        label: data.label,
        fullAddress: data.fullAddress,
        landmark: data.landmark || null,
        sectorId: sector.id,
        sectorName: sector.name,
        city: sector.city,
        pincode: data.pincode || null,
        isDefault: Boolean(data.isDefault),
      },
      include: { sector: true },
    });
    res.status(201).json({ address });
  })
);

router.put(
  '/addresses/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    const existing = await prisma.address.findUnique({ where: { id: req.params.id } });
    if (!existing || existing.userId !== req.user.id) {
      return res.status(404).json({ error: 'Address not found.' });
    }
    const data = addressSchema.parse(req.body);
    const sector = await prisma.deliverySector.findUnique({ where: { id: data.sectorId } });
    if (!sector || !sector.isEnabled) {
      return res.status(400).json({ error: 'Selected sector is not currently serviceable.' });
    }

    if (data.isDefault) {
      await prisma.address.updateMany({
        where: { userId: req.user.id },
        data: { isDefault: false },
      });
    }

    const address = await prisma.address.update({
      where: { id: existing.id },
      data: {
        label: data.label,
        fullAddress: data.fullAddress,
        landmark: data.landmark || null,
        sectorId: sector.id,
        sectorName: sector.name,
        city: sector.city,
        pincode: data.pincode || null,
        isDefault: Boolean(data.isDefault),
      },
      include: { sector: true },
    });
    res.json({ address });
  })
);

router.delete(
  '/addresses/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    const existing = await prisma.address.findUnique({ where: { id: req.params.id } });
    if (!existing || existing.userId !== req.user.id) {
      return res.status(404).json({ error: 'Address not found.' });
    }
    await prisma.address.delete({ where: { id: existing.id } });
    res.json({ ok: true });
  })
);

export default router;
