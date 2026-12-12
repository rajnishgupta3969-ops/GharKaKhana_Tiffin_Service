import crypto from 'crypto';
import QRCode from 'qrcode';
import Razorpay from 'razorpay';
import { config } from '../config/env.js';

let razorpayClient = null;
if (config.razorpay.isConfigured) {
  razorpayClient = new Razorpay({
    key_id: config.razorpay.keyId,
    key_secret: config.razorpay.keySecret,
  });
}

export function buildUpiPaymentLink({ amount, orderNumber, note }) {
  const formattedAmount = Number(amount).toFixed(2);
  const tn = note || `Ghar Ka Khana ${orderNumber}`;
  return (
    `upi://pay?pa=${encodeURIComponent(config.business.upiId)}` +
    `&pn=${encodeURIComponent(config.business.name)}` +
    `&am=${encodeURIComponent(formattedAmount)}` +
    `&cu=INR` +
    `&tr=${encodeURIComponent(orderNumber)}` +
    `&tn=${encodeURIComponent(tn)}`
  );
}

export async function generateUpiQrDataUrl(upiLink) {
  return QRCode.toDataURL(upiLink, {
    width: 280,
    margin: 2,
    color: {
      dark: '#29251f',
      light: '#ffffff',
    },
  });
}

export function getPaymentCapabilities() {
  return {
    upiId: config.business.upiId,
    razorpayEnabled: config.razorpay.isConfigured,
    razorpayKeyId: config.razorpay.isConfigured ? config.razorpay.keyId : null,
    mode: config.razorpay.isConfigured ? 'LIVE_OR_GATEWAY' : 'TEST_MANUAL_VERIFICATION',
  };
}

export async function createRazorpayGatewayOrder({ amount, orderNumber, orderId }) {
  if (!razorpayClient) {
    return {
      mode: 'TEST_MANUAL_VERIFICATION',
      gatewayConfigured: false,
      razorpayOrderId: null,
      amountPaise: Math.round(amount * 100),
      currency: 'INR',
      keyId: null,
      message:
        'Razorpay API credentials are not configured. Use UPI QR + UTR manual admin verification or configure RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET.',
    };
  }

  const rzpOrder = await razorpayClient.orders.create({
    amount: Math.round(amount * 100),
    currency: 'INR',
    receipt: orderNumber,
    notes: {
      orderId,
      orderNumber,
      business: config.business.name,
    },
  });

  return {
    mode: 'RAZORPAY_GATEWAY',
    gatewayConfigured: true,
    razorpayOrderId: rzpOrder.id,
    amountPaise: rzpOrder.amount,
    currency: rzpOrder.currency,
    keyId: config.razorpay.keyId,
  };
}

export function verifyRazorpayCheckoutSignature({ razorpayOrderId, razorpayPaymentId, razorpaySignature }) {
  if (!config.razorpay.isConfigured) {
    return false;
  }
  const expected = crypto
    .createHmac('sha256', config.razorpay.keySecret)
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest('hex');

  const expectedBuf = Buffer.from(expected, 'utf8');
  const providedBuf = Buffer.from(String(razorpaySignature || ''), 'utf8');
  if (expectedBuf.length !== providedBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, providedBuf);
}

export function verifyRazorpayWebhookSignature(rawBodyBuffer, signatureHeader) {
  if (!config.razorpay.webhookSecret || !signatureHeader) {
    return false;
  }
  const expected = crypto
    .createHmac('sha256', config.razorpay.webhookSecret)
    .update(rawBodyBuffer)
    .digest('hex');

  const expectedBuf = Buffer.from(expected, 'utf8');
  const providedBuf = Buffer.from(String(signatureHeader), 'utf8');
  if (expectedBuf.length !== providedBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, providedBuf);
}
