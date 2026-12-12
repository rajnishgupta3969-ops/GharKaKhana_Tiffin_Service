import express from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { optionalAuth, requireAuth } from '../middleware/auth.js';

const router = express.Router();

router.get(
  '/categories',
  asyncHandler(async (_req, res) => {
    const categories = await prisma.category.findMany({
      where: { isActive: true },
      orderBy: { displayOrder: 'asc' },
    });
    res.json({ categories });
  })
);

router.get(
  '/items',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const { category, search, special, bestseller, featured } = req.query;
    const where = {};

    if (category && category !== 'all') {
      where.category = { slug: String(category) };
    }
    if (special === 'true') where.isTodaysSpecial = true;
    if (bestseller === 'true') where.isBestseller = true;
    if (featured === 'true') where.isFeatured = true;
    if (search && String(search).trim()) {
      const q = String(search).trim();
      where.OR = [
        { name: { contains: q } },
        { description: { contains: q } },
        { tags: { contains: q } },
      ];
    }

    const items = await prisma.menuItem.findMany({
      where,
      include: {
        category: true,
        reviews: {
          where: { isApproved: true },
          select: { rating: true },
        },
      },
      orderBy: [{ isTodaysSpecial: 'desc' }, { isBestseller: 'desc' }, { createdAt: 'asc' }],
    });

    let favSet = new Set();
    if (req.user) {
      const favs = await prisma.favourite.findMany({
        where: { userId: req.user.id },
        select: { menuItemId: true },
      });
      favSet = new Set(favs.map((f) => f.menuItemId));
    }

    const enriched = items.map((item) => {
      const count = item.reviews.length;
      const avgRating =
        count > 0 ? Number((item.reviews.reduce((s, r) => s + r.rating, 0) / count).toFixed(1)) : 4.8;
      const { reviews, ...rest } = item;
      return {
        ...rest,
        avgRating,
        reviewCount: count,
        isFavourite: favSet.has(item.id),
      };
    });

    res.json({ items: enriched });
  })
);

router.get(
  '/favourites',
  requireAuth,
  asyncHandler(async (req, res) => {
    const favourites = await prisma.favourite.findMany({
      where: { userId: req.user.id },
      include: {
        menuItem: {
          include: { category: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json({
      items: favourites.map((f) => ({ ...f.menuItem, isFavourite: true })),
    });
  })
);

router.post(
  '/favourites/:menuItemId',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { menuItemId } = req.params;
    const item = await prisma.menuItem.findUnique({ where: { id: menuItemId } });
    if (!item) {
      return res.status(404).json({ error: 'Menu item not found.' });
    }

    const existing = await prisma.favourite.findUnique({
      where: { userId_menuItemId: { userId: req.user.id, menuItemId } },
    });

    if (existing) {
      await prisma.favourite.delete({ where: { id: existing.id } });
      return res.json({ isFavourite: false });
    }

    await prisma.favourite.create({
      data: { userId: req.user.id, menuItemId },
    });
    res.status(201).json({ isFavourite: true });
  })
);

router.get(
  '/reviews',
  asyncHandler(async (req, res) => {
    const { menuItemId } = req.query;
    const where = { isApproved: true };
    if (menuItemId) where.menuItemId = String(menuItemId);

    const reviews = await prisma.review.findMany({
      where,
      include: {
        user: { select: { id: true, name: true } },
        menuItem: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 30,
    });
    res.json({ reviews });
  })
);

const reviewSchema = z.object({
  menuItemId: z.string().optional().nullable(),
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().min(5).max(500),
});

router.post(
  '/reviews',
  requireAuth,
  asyncHandler(async (req, res) => {
    const data = reviewSchema.parse(req.body);
    const review = await prisma.review.create({
      data: {
        userId: req.user.id,
        menuItemId: data.menuItemId || null,
        rating: data.rating,
        comment: data.comment,
        isApproved: true,
      },
      include: {
        user: { select: { id: true, name: true } },
        menuItem: { select: { id: true, name: true } },
      },
    });
    res.status(201).json({ review });
  })
);

export default router;
