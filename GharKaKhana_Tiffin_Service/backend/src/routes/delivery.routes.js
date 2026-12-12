import express from 'express';
import { prisma } from '../config/prisma.js';
import { asyncHandler } from '../middleware/errorHandler.js';

const router = express.Router();

// Strictly returns ONLY admin-enabled sectors to customers
router.get(
  '/sectors',
  asyncHandler(async (_req, res) => {
    const sectors = await prisma.deliverySector.findMany({
      where: { isEnabled: true },
      orderBy: [{ city: 'asc' }, { name: 'asc' }],
    });
    res.json({ sectors });
  })
);

router.get(
  '/check',
  asyncHandler(async (req, res) => {
    const q = String(req.query.q || '').trim().toLowerCase();
    if (!q) {
      return res.json({ serviceable: false, matches: [] });
    }
    const enabled = await prisma.deliverySector.findMany({
      where: { isEnabled: true },
    });
    const matches = enabled.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.city.toLowerCase().includes(q)
    );
    res.json({
      serviceable: matches.length > 0,
      matches,
    });
  })
);

router.get(
  '/slots',
  asyncHandler(async (_req, res) => {
    const slots = await prisma.deliverySlot.findMany({
      where: { isActive: true },
      orderBy: { startTime: 'asc' },
    });
    res.json({ slots });
  })
);

// Public API for nearby kitchen workers and website settings
router.get(
  '/nearby-cooks',
  asyncHandler(async (req, res) => {
    const locality = String(req.query.locality || '').trim();
    const city = String(req.query.city || '').trim();

    const where = { isAvailable: true };
    if (city) where.city = city;

    let workers = await prisma.kitchenWorker.findMany({
      where,
      select: {
        id: true,
        name: true,
        role: true,
        locality: true,
        city: true,
        specialty: true,
        experienceYrs: true,
        dailyCapacity: true,
        shift: true,
        rating: true,
        photoUrl: true,
        bio: true,
        latitude: true,
        longitude: true,
      },
      orderBy: { rating: 'desc' },
    });

    if (locality) {
      const q = locality.toLowerCase();
      workers = workers.filter((w) => w.locality.toLowerCase().includes(q));
    }

    res.json({ workers });
  })
);

router.get(
  '/public-settings',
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

export default router;
