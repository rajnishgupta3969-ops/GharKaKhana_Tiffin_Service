import express from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { buildWhatsAppClickLink, dispatchEnquiryWhatsAppNotification } from '../services/whatsappService.js';

const router = express.Router();

const enquirySchema = z.object({
  name: z.string().trim().min(2).max(80),
  phone: z.string().trim().min(10).max(15),
  location: z.string().trim().min(2).max(80),
  sectorName: z.string().trim().max(80).optional().nullable(),
  preference: z.string().trim().min(2).max(100),
  message: z.string().trim().max(500).optional().nullable(),
});

router.post(
  '/',
  asyncHandler(async (req, res) => {
    const data = enquirySchema.parse(req.body);
    const enquiry = await prisma.enquiry.create({
      data: {
        name: data.name,
        phone: data.phone,
        location: data.location,
        sectorName: data.sectorName || null,
        preference: data.preference,
        message: data.message || null,
      },
    });

    const waText = [
      `Hello Ghar Ka Khana!`,
      `Name: ${data.name}`,
      `Phone: ${data.phone}`,
      `Location: ${data.location}${data.sectorName ? ` (${data.sectorName})` : ''}`,
      `Requirement: ${data.preference}`,
      `Message: ${data.message || "Please share today's menu and tiffin details."}`,
    ].join('\n');

    const notifResult = await dispatchEnquiryWhatsAppNotification(enquiry);

    res.status(201).json({
      enquiry,
      whatsappUrl: buildWhatsAppClickLink(waText),
      whatsappNotification: notifResult,
    });
  })
);

export default router;
