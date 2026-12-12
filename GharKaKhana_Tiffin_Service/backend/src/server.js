import app from './app.js';
import { config } from './config/env.js';

app.listen(config.port, () => {
  console.log(`\n🍲 Ghar Ka Khana API running on http://localhost:${config.port}`);
  console.log(`   UPI ID: ${config.business.upiId} | WhatsApp: ${config.business.whatsappDisplay}`);
  console.log(`   Razorpay: ${config.razorpay.isConfigured ? 'Configured' : 'Test/Manual Verification Mode'}`);
  console.log(`   WhatsApp Cloud API: ${config.whatsappCloud.isConfigured ? 'Configured' : 'Manual Fallback Mode'}\n`);
});
