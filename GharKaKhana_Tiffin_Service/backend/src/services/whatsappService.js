import { config } from '../config/env.js';
import { prisma } from '../config/prisma.js';

export function formatOrderWhatsAppMessage(order, items) {
  const itemLines = items
    .map((item) => {
      let customSummary = '';
      if (item.customizationJson) {
        try {
          const c = JSON.parse(item.customizationJson);
          const parts = [];
          if (c.rotiOption && c.rotiOption !== 'DEFAULT') parts.push(c.rotiOption);
          if (c.extraRice) parts.push('Extra Rice');
          if (c.extraSabzi) parts.push('Extra Sabzi');
          if (c.spiceLevel) parts.push(c.spiceLevel);
          if (c.preference) parts.push(c.preference);
          if (c.instructions) parts.push(`Note: ${c.instructions}`);
          if (parts.length > 0) customSummary = ` (${parts.join(', ')})`;
        } catch {
          // ignore malformed customization json
        }
      }
      return `- ${item.itemName} x ${item.quantity}${customSummary} = ₹${item.lineTotal}`;
    })
    .join('\n');

  const totalQty = items.reduce((sum, i) => sum + i.quantity, 0);

  return [
    `🍽️ *New Order — Ghar Ka Khana*`,
    `Order ID: *${order.orderNumber}*`,
    `Customer: ${order.customerName}`,
    `Phone: ${order.customerPhone}`,
    ``,
    `*Items (${totalQty} total):*`,
    itemLines,
    ``,
    `Subtotal: ₹${order.subtotal + order.customizationTotal}`,
    `Delivery (${order.sectorName}): ₹${order.deliveryCharge}`,
    order.discountAmount > 0 ? `Discount: -₹${order.discountAmount}` : null,
    `*Total Amount: ₹${order.totalAmount}*`,
    `Payment Method: ${order.paymentMethod}`,
    `Payment Status: ${order.paymentStatus}`,
    order.transactionRef ? `Transaction Ref (UTR): ${order.transactionRef}` : null,
    ``,
    `Delivery Address: ${order.deliveryAddress} (${order.sectorName}, ${order.city})`,
    `Delivery Date & Slot: ${order.deliveryDate} | ${order.deliverySlotLabel}`,
    order.specialInstructions ? `Instructions: ${order.specialInstructions}` : null,
  ]
    .filter(Boolean)
    .join('\n');
}

export async function dispatchEnquiryWhatsAppNotification(enquiry) {
  const messageBody = [
    `📩 *New Enquiry — Ghar Ka Khana*`,
    `Name: *${enquiry.name}*`,
    `Phone: *${enquiry.phone}*`,
    `Location: ${enquiry.location}${enquiry.sectorName ? ` (${enquiry.sectorName})` : ''}`,
    `Requirement: ${enquiry.preference}`,
    `Message: ${enquiry.message || "Please share today's menu and tiffin details."}`,
  ].join('\n');

  const manualFallbackUrl = buildWhatsAppClickLink(messageBody);

  if (!config.whatsappCloud.isConfigured) {
    const log = await prisma.notificationLog.create({
      data: {
        channel: 'WHATSAPP',
        recipientPhone: config.business.whatsappNumber,
        eventType: 'ENQUIRY_RECEIVED',
        messageBody,
        providerMode: 'MANUAL_FALLBACK',
        status: 'QUEUED_MANUAL',
        errorDetail:
          'WHATSAPP_CLOUD_API_TOKEN / WHATSAPP_PHONE_NUMBER_ID not configured in backend/.env. Automatic dispatch skipped.',
      },
    });
    return {
      sentAutomatically: false,
      status: log.status,
      providerMode: log.providerMode,
      manualWhatsAppUrl: manualFallbackUrl,
    };
  }

  try {
    const url = `https://graph.facebook.com/${config.whatsappCloud.apiVersion}/${config.whatsappCloud.phoneNumberId}/messages`;
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.whatsappCloud.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to: config.business.whatsappNumber,
        type: 'text',
        text: { preview_url: false, body: messageBody },
      }),
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data?.error?.message || `HTTP ${response.status}`);
    }

    const externalMessageId = data?.messages?.[0]?.id || null;
    await prisma.notificationLog.create({
      data: {
        channel: 'WHATSAPP',
        recipientPhone: config.business.whatsappNumber,
        eventType: 'ENQUIRY_RECEIVED',
        messageBody,
        providerMode: 'CLOUD_API',
        status: 'SENT',
        externalMessageId,
      },
    });

    return {
      sentAutomatically: true,
      status: 'SENT',
      providerMode: 'CLOUD_API',
      externalMessageId,
      manualWhatsAppUrl: manualFallbackUrl,
    };
  } catch (err) {
    await prisma.notificationLog.create({
      data: {
        channel: 'WHATSAPP',
        recipientPhone: config.business.whatsappNumber,
        eventType: 'ENQUIRY_RECEIVED',
        messageBody,
        providerMode: 'CLOUD_API',
        status: 'FAILED',
        errorDetail: err.message,
      },
    });
    return {
      sentAutomatically: false,
      status: 'FAILED',
      providerMode: 'CLOUD_API',
      error: err.message,
      manualWhatsAppUrl: manualFallbackUrl,
    };
  }
}

export function buildWhatsAppClickLink(messageBody, targetPhone = config.business.whatsappNumber) {
  const cleanPhone = targetPhone.replace(/[^0-9]/g, '');
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(messageBody)}`;
}

export async function dispatchBusinessWhatsAppNotification({ order, items, eventType = 'ORDER_PLACED' }) {
  const messageBody = formatOrderWhatsAppMessage(order, items);
  const manualFallbackUrl = buildWhatsAppClickLink(messageBody);

  if (!config.whatsappCloud.isConfigured) {
    const log = await prisma.notificationLog.create({
      data: {
        channel: 'WHATSAPP',
        recipientPhone: config.business.whatsappNumber,
        orderId: order.id,
        eventType,
        messageBody,
        providerMode: 'MANUAL_FALLBACK',
        status: 'QUEUED_MANUAL',
        errorDetail:
          'WHATSAPP_CLOUD_API_TOKEN / WHATSAPP_PHONE_NUMBER_ID not configured. Automatic API dispatch skipped; manual WhatsApp link provided.',
      },
    });
    return {
      sentAutomatically: false,
      status: log.status,
      providerMode: log.providerMode,
      manualWhatsAppUrl: manualFallbackUrl,
      notice:
        'WhatsApp Cloud API credentials are not configured in .env, so an automatic WhatsApp message was NOT sent. Use the WhatsApp link or configure Meta Cloud API.',
    };
  }

  try {
    const url = `https://graph.facebook.com/${config.whatsappCloud.apiVersion}/${config.whatsappCloud.phoneNumberId}/messages`;
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.whatsappCloud.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to: config.business.whatsappNumber,
        type: 'text',
        text: { preview_url: false, body: messageBody },
      }),
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data?.error?.message || `HTTP ${response.status}`);
    }

    const externalMessageId = data?.messages?.[0]?.id || null;
    await prisma.notificationLog.create({
      data: {
        channel: 'WHATSAPP',
        recipientPhone: config.business.whatsappNumber,
        orderId: order.id,
        eventType,
        messageBody,
        providerMode: 'CLOUD_API',
        status: 'SENT',
        externalMessageId,
      },
    });

    return {
      sentAutomatically: true,
      status: 'SENT',
      providerMode: 'CLOUD_API',
      externalMessageId,
      manualWhatsAppUrl: manualFallbackUrl,
    };
  } catch (err) {
    await prisma.notificationLog.create({
      data: {
        channel: 'WHATSAPP',
        recipientPhone: config.business.whatsappNumber,
        orderId: order.id,
        eventType,
        messageBody,
        providerMode: 'CLOUD_API',
        status: 'FAILED',
        errorDetail: err.message,
      },
    });
    return {
      sentAutomatically: false,
      status: 'FAILED',
      providerMode: 'CLOUD_API',
      error: err.message,
      manualWhatsAppUrl: manualFallbackUrl,
    };
  }
}
