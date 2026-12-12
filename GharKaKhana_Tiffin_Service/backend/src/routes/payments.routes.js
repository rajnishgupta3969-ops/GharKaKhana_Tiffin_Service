import express from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { requireAuth } from '../middleware/auth.js';
import {
  createRazorpayGatewayOrder,
  getPaymentCapabilities,
  verifyRazorpayCheckoutSignature,
  verifyRazorpayWebhookSignature,
} from '../services/paymentService.js';

const router = express.Router();

router.get('/capabilities', (_req, res) => {
  res.json(getPaymentCapabilities());
});

router.post(
  '/razorpay/create-order',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { orderId } = z.object({ orderId: z.string().min(1) }).parse(req.body);
    const order = await prisma.order.findUnique({ where: { id: orderId } });
    if (!order || order.userId !== req.user.id) {
      return res.status(404).json({ error: 'Order not found.' });
    }
    if (order.paymentStatus === 'PAID') {
      return res.status(409).json({ error: 'This order is already paid.' });
    }

    const rzp = await createRazorpayGatewayOrder({
      amount: order.totalAmount,
      orderNumber: order.orderNumber,
      orderId: order.id,
    });

    if (rzp.razorpayOrderId) {
      await prisma.order.update({
        where: { id: order.id },
        data: { razorpayOrderId: rzp.razorpayOrderId },
      });
    }

    res.json(rzp);
  })
);

const verifySchema = z.object({
  orderId: z.string().min(1),
  razorpay_order_id: z.string().min(1),
  razorpay_payment_id: z.string().min(1),
  razorpay_signature: z.string().min(1),
});

router.post(
  '/razorpay/verify',
  requireAuth,
  asyncHandler(async (req, res) => {
    const data = verifySchema.parse(req.body);
    const order = await prisma.order.findUnique({ where: { id: data.orderId } });
    if (!order || order.userId !== req.user.id) {
      return res.status(404).json({ error: 'Order not found.' });
    }
    if (order.paymentStatus === 'PAID') {
      return res.json({ order, alreadyPaid: true });
    }
    if (order.razorpayOrderId !== data.razorpay_order_id) {
      return res.status(400).json({ error: 'Razorpay order mismatch.' });
    }

    const isValid = verifyRazorpayCheckoutSignature({
      razorpayOrderId: data.razorpay_order_id,
      razorpayPaymentId: data.razorpay_payment_id,
      razorpaySignature: data.razorpay_signature,
    });

    if (!isValid) {
      await prisma.order.update({
        where: { id: order.id },
        data: { paymentStatus: 'FAILED' },
      });
      return res.status(400).json({ error: 'Invalid payment signature. Verification failed.' });
    }

    const updated = await prisma.order.update({
      where: { id: order.id },
      data: {
        paymentStatus: 'PAID',
        razorpayPaymentId: data.razorpay_payment_id,
        transactionRef: data.razorpay_payment_id,
        status: 'Payment Confirmed',
        paymentVerifiedBy: 'RAZORPAY_SIGNATURE',
        paymentVerifiedAt: new Date(),
        statusHistory: {
          create: {
            status: 'Payment Confirmed',
            note: `Payment verified via Razorpay (${data.razorpay_payment_id}).`,
            updatedBy: 'RAZORPAY',
          },
        },
      },
      include: { items: true, statusHistory: { orderBy: { createdAt: 'asc' } } },
    });

    res.json({ order: updated });
  })
);

// Server-side webhook handler (expects raw Buffer from express.raw in app.js)
export async function handleRazorpayWebhook(req, res) {
  const signature = req.headers['x-razorpay-signature'];
  const rawBody = req.body;

  if (!Buffer.isBuffer(rawBody) || !verifyRazorpayWebhookSignature(rawBody, signature)) {
    return res.status(400).json({ error: 'Invalid webhook signature.' });
  }

  const event = JSON.parse(rawBody.toString('utf8'));
  const paymentEntity = event?.payload?.payment?.entity;

  if (event?.event === 'payment.captured' && paymentEntity?.order_id) {
    const order = await prisma.order.findFirst({
      where: { razorpayOrderId: paymentEntity.order_id },
    });
    if (order && order.paymentStatus !== 'PAID') {
      await prisma.order.update({
        where: { id: order.id },
        data: {
          paymentStatus: 'PAID',
          razorpayPaymentId: paymentEntity.id,
          transactionRef: paymentEntity.id,
          status: 'Payment Confirmed',
          paymentVerifiedBy: 'RAZORPAY_WEBHOOK',
          paymentVerifiedAt: new Date(),
          statusHistory: {
            create: {
              status: 'Payment Confirmed',
              note: `Webhook confirmed payment (${paymentEntity.id}).`,
              updatedBy: 'RAZORPAY_WEBHOOK',
            },
          },
        },
      });
    }
  } else if (event?.event === 'payment.failed' && paymentEntity?.order_id) {
    const order = await prisma.order.findFirst({
      where: { razorpayOrderId: paymentEntity.order_id },
    });
    if (order && order.paymentStatus !== 'PAID') {
      await prisma.order.update({
        where: { id: order.id },
        data: { paymentStatus: 'FAILED' },
      });
    }
  }

  res.json({ received: true });
}

const submitUtrSchema = z.object({
  orderId: z.string().min(1),
  transactionRef: z
    .string()
    .trim()
    .min(8, 'Enter a valid 8-24 character UPI UTR / transaction reference number.')
    .max(40),
});

// IMPORTANT: Submitting a UTR NEVER marks an order PAID.
// It places the order in VERIFICATION_REQUESTED so the admin confirms receipt in their bank/UPI app.
router.post(
  '/upi/submit-utr',
  requireAuth,
  asyncHandler(async (req, res) => {
    const data = submitUtrSchema.parse(req.body);
    const order = await prisma.order.findUnique({ where: { id: data.orderId } });
    if (!order || order.userId !== req.user.id) {
      return res.status(404).json({ error: 'Order not found.' });
    }
    if (order.paymentStatus === 'PAID') {
      return res.status(409).json({ error: 'Payment is already confirmed for this order.' });
    }

    const duplicateRef = await prisma.order.findFirst({
      where: {
        transactionRef: data.transactionRef,
        id: { not: order.id },
      },
    });
    if (duplicateRef) {
      return res.status(409).json({
        error: 'This transaction reference number has already been submitted for another order.',
      });
    }

    const updated = await prisma.order.update({
      where: { id: order.id },
      data: {
        transactionRef: data.transactionRef,
        paymentStatus: 'VERIFICATION_REQUESTED',
        status: 'Payment Pending',
        statusHistory: {
          create: {
            status: 'Payment Pending',
            note: `Customer submitted UPI UTR ${data.transactionRef}. Pending admin verification.`,
            updatedBy: req.user.email,
          },
        },
      },
      include: { items: true, statusHistory: { orderBy: { createdAt: 'asc' } } },
    });

    res.json({
      order: updated,
      message:
        'Transaction reference saved. Your order remains in Payment Pending until our team verifies receipt in the UPI account.',
    });
  })
);

export default router;
