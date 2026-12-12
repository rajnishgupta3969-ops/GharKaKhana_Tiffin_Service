# Ghar Ka Khana — Full-Stack Homemade Food & Tiffin Ordering Platform

A production-ready, full-stack homemade food ordering and tiffin subscription platform built for **Greater Noida and Noida, Uttar Pradesh**, preserving the warm editorial identity of **Ghar Ka Khana** (`GK` emblem, cream `#f7f4ed`, earthy brown `#29251f`, muted orange `#c65d32`, natural green `#354b37`, Playfair Display & DM Sans typography).

- **Business WhatsApp:** `+91 9955303969`
- **Official UPI ID:** `connect@9955303969`
- **Currency:** INR (`₹`)

---

## Folder Structure

```text
GharKaKhana_Tiffin_Service/
├── package.json                 # Monorepo scripts (install:all, db:setup, dev, build, start)
├── .env.example                 # Complete environment variable template
├── .gitignore
├── README.md
├── legacy-starter/              # Preserved original static starter (index.html, style.css, script.js)
├── backend/
│   ├── package.json
│   ├── .env
│   ├── prisma/
│   │   ├── schema.prisma        # Full relational database schema (SQLite dev / PostgreSQL prod)
│   │   └── seed.js              # Seeds admin, demo customers, 9 categories, 18 dishes, 9 tiffin plans, sectors, slots, coupons, reviews
│   ├── uploads/                 # Local uploaded food images (/uploads)
│   └── src/
│       ├── server.js            # Express server entry point
│       ├── app.js               # Security headers, CORS, raw webhook parser, rate limits, routes
│       ├── config/              # Env config & Prisma client singleton
│       ├── middleware/          # JWT httpOnly cookie auth, admin guard, multer/Cloudinary upload, Zod error handler
│       ├── services/            # Authoritative pricing, Razorpay/UPI QR, WhatsApp Cloud API + honest fallback
│       └── routes/              # auth, menu, delivery, orders, payments, subscriptions, offers, enquiries, admin
└── frontend/
    ├── package.json
    ├── vite.config.js
    ├── index.html
    └── src/
        ├── index.css            # Tailwind CSS v4 + Ghar Ka Khana editorial design tokens
        ├── api/client.js        # Fetch wrapper with credentials
        ├── context/             # AuthContext, CartContext
        ├── components/          # Navbar, Footer, FoodCard, CustomizationModal, CartDrawer, OrderStatusTracker, UpiQrPaymentBox, ProtectedRoute
        └── pages/               # HomePage, MenuPage, TiffinPlansPage, CheckoutPage, LoginPage, AccountPage, OrderTrackingPage, AdminLoginPage, AdminDashboardPage
```

---

## Core Capabilities Implemented

### 1. Customer Storefront & Menu
- **Homepage:** Editorial hero banner, brand story, Today's Special menu, Bestsellers, Why Choose Us, active offers strip, Tiffin plans, customer reviews, dynamic sector serviceability checker, and WhatsApp enquiry form.
- **9 Menu Categories:** Breakfast, Lunch, Dinner, Veg Thali, Paneer Specials, Rice and Dal, Paratha, Snacks, Weekly Specials.
- **Food Customization Modal:** Roti count adjustment (`Default`, `No Roti`, `+2`, `+4`), Extra Rice (`+₹30`), Extra Sabzi (`+₹45`), Spice level, Dietary preference (`Regular`, `Less Oil`, `Jain`, `Extra Desi Ghee`), and special instructions.
- **Tiffin Subscriptions:** Daily, Weekly, and Monthly plans across Lunch, Dinner, and Lunch + Dinner with start date, delivery slot, dietary preference, duration cycles, and **Pause / Resume / Cancel request** workflows.

### 2. Customer Account & Checkout
- Registration, Login/Logout (`bcryptjs` + `httpOnly` JWT cookies), Profile management, Saved delivery addresses, Order history, **1-click Repeat Order**, Favourite meals, Referral rewards, and Review submission.
- Persistent Meal Box cart, server-side authoritative quote (`/api/orders/quote`), coupon & referral validation (`WELCOME15`, `GHAR50`, `REPEAT10`, `FESTIVE75`), sector-based delivery charges & minimum order checks, and idempotency keys to prevent duplicate orders.

### 3. Honest Payment Verification (UPI QR + Razorpay)
- **Dynamic UPI Link & Scannable QR Code:** Generates `upi://pay?pa=connect@9955303969&...` QR codes for every order and subscription.
- **Never auto-marks orders PAID on click or UTR upload:** Submitting a UTR places the order in `VERIFICATION_REQUESTED` (`Payment Pending`) until the Admin verifies receipt in the UPI/bank app and confirms it from the Admin Dashboard.
- **Razorpay Integration:** Supports server-side HMAC SHA-256 signature verification (`/api/payments/razorpay/verify`) and raw-body webhook verification (`/api/payments/razorpay/webhook`). When Razorpay API credentials are absent in `.env`, the checkout clearly operates in **Test / Manual Verification Mode**.

### 4. WhatsApp Business Notifications
- Uses **Meta WhatsApp Cloud API** (`WHATSAPP_CLOUD_API_TOKEN` & `WHATSAPP_PHONE_NUMBER_ID`) when configured to send automatic order alerts to `+91 9955303969` and logs every dispatch in `NotificationLog`.
- When credentials are missing, honestly logs `QUEUED_MANUAL` (`MANUAL_FALLBACK`) without claiming automatic delivery and provides a pre-filled `wa.me/919955303969` link.

### 5. Delivery Coverage (Greater Noida & Noida)
- Customers **only** see and order from sectors where `isEnabled === true` in the database.
- Greater Noida (Alpha 1 & 2, Beta 1 & 2, Gamma 1 & 2, Delta 1–3, Pari Chowk, Knowledge Park I–III; Knowledge Park V disabled until admin enables) and Noida (Sectors 18, 62, 63, 75, 76, 137, 142; Sector 150 disabled until admin enables).

### 6. Admin Dashboard (`/admin`)
- Protected by role-based `requireAdmin` middleware and `/admin/login`.
- Modules: **Overview**, **Order Management** (all 8 order statuses + rider assignment), **Menu Management** (add/edit/toggle + image upload), **Customers & Subscriptions**, **Payment & Refund Ledger**, **Delivery Coverage & Time Slots**, **Offers & WhatsApp Logs**, and **Reports & Analytics**.

---

## Database Setup & Local Development

### Prerequisites
- Node.js `v20+` (verified on `v24.19.0`) and `npm`

### Step-by-Step Setup
```bash
# 1. Navigate to the project folder
cd GharKaKhana_Tiffin_Service

# 2. Install root, backend, and frontend dependencies
npm run install:all

# 3. Copy .env.example to backend/.env (already pre-configured for local SQLite dev)
# Adjust JWT_SECRET or optional Razorpay/WhatsApp/Cloudinary keys as needed

# 4. Push Prisma schema to SQLite and seed initial data
npm run db:setup

# 5. Start both Express API (:5000) and Vite React UI (:5173)
npm run dev
```

Open **http://localhost:5173** in your browser.

### Default Seeded Credentials
- **Admin Dashboard (`/admin/login`):** `admin@gharkakhana.in` / `Admin@GharKaKhana2026`
- **Demo Customer (`/login`):** `ananya@example.com` / `Customer@123`

---

## External Integrations Setup (Optional for Live Production)
1. **Razorpay:** Add `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and `RAZORPAY_WEBHOOK_SECRET` in `backend/.env`. Point Razorpay webhook to `POST https://your-domain.com/api/payments/razorpay/webhook`.
2. **WhatsApp Cloud API:** Create a Meta Developer app with WhatsApp product, add `WHATSAPP_CLOUD_API_TOKEN` and `WHATSAPP_PHONE_NUMBER_ID` in `backend/.env`.
3. **Cloudinary:** Add `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` in `backend/.env` for cloud image hosting (otherwise images are stored locally in `backend/uploads/`).
4. **PostgreSQL Production Switch:** Change `provider = "postgresql"` in `backend/prisma/schema.prisma`, set PostgreSQL `DATABASE_URL` in `backend/.env`, and run `npx prisma db push && npm run db:seed`.

---

## Production Build & Single-Server Deployment
The Express backend automatically serves `frontend/dist` when built:
```bash
npm run build
NODE_ENV=production npm start
```

### Deploy on Render (1-Click Blueprint with PostgreSQL)
A `render.yaml` Blueprint is included at the repository root. It provisions both the Node.js web service (`ghar-ka-khana`) and a managed PostgreSQL database (`ghar-ka-khana-db`), automatically switches Prisma to PostgreSQL via `backend/prisma/prepare-db.mjs`, builds the React frontend, pushes the schema, seeds initial data, and serves everything from one URL.

1. Push your latest commit to GitHub (`main` branch).
2. Open [Render Dashboard](https://dashboard.render.com/) -> **New +** -> **Blueprint**.
3. Connect your GitHub repo `rajnishgupta3969-ops/GharKaKhana_Tiffin_Service`.
4. Render automatically detects `render.yaml` (with `rootDir: GharKaKhana_Tiffin_Service`) and clicks **Apply**.
5. Once live, optionally add `RAZORPAY_*`, `WHATSAPP_CLOUD_*`, or `CLOUDINARY_*` environment variables in Render -> **Environment**, and change `SEED_ADMIN_PASSWORD` after your first login.

#### Manual Web Service Option on Render
If deploying manually as a single Web Service without Blueprint:
- **Root Directory:** `GharKaKhana_Tiffin_Service`
- **Build Command:** `npm run render:build`
- **Start Command:** `npm run render:start`
- **Health Check Path:** `/api/health`
- **Environment Variables:** `NODE_ENV=production`, `JWT_SECRET=<random-64-char-hex>`, `DATABASE_URL=<postgres-or-sqlite>`
