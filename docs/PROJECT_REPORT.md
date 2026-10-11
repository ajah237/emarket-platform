# ICT 6112: Advanced Web Programming — Final Examination Report
**Project Title:** Full-Stack Multi-Vendor E-Commerce Marketplace (E-Market)  
**Course Code:** ICT 6112  
**Instructor:** Engr. Tanwi Nkiamboh  
**Academic Term:** Summer 2026  
**Author:** Candidate for Examination  

---

## Table of Contents
1. Executive Summary
2. System Architecture & Component Design
3. Database Modeling & Data Integrity
4. RESTful API Architecture & Endpoints
5. Security, Cryptography & Vulnerability Protection
6. Payment Gateway Integration & Transaction Ledger
7. Multi-Vendor Marketplace Logic & Concurrency Control
8. Front-End Engineering & User Experience
9. Deployment, Cloud Infrastructure & Scalability
10. Verification, Testing & Quality Assurance

---

## 1. Executive Summary

E-Market is an enterprise-grade full-stack multi-vendor electronic marketplace developed to satisfy all grading requirements of ICT 6112 (Advanced Web Programming). The application bridges independent sellers and consumers in an interactive, responsive web environment.

Key technical deliverables include:
- **Client Tier:** Modern React 18 Single Page Application (SPA) with responsive design, faceted real-time search, dynamic filtering (category, price range, star rating, stock status), shopping cart, wishlist, and customer reviews.
- **Server Tier:** Express.js REST API providing strict endpoint validation (Zod schemas), asynchronous error propagation, role-based authorization (`buyer`, `seller`, `admin`), and seller data isolation.
- **Database Tier:** MongoDB (Mongoose ODM) with automated indexing, schema-level validations, embedded development instance fallback (`mongodb-memory-server`), and automated seed mechanisms.
- **Payment Processing:** Dual-mode payment gateway featuring production-grade Stripe Checkout integration (with cryptographic webhook verification) alongside a demo sandbox with standard card test vectors, plus Cash on Delivery (COD).
- **Security Engineering:** Stateless JSON Web Token (JWT) sessions, salted bcrypt password hashing, field-level AES-256-GCM symmetric encryption for sensitive Personally Identifiable Information (PII), strict rate limiting, Helmet HTTP security headers, and NoSQL injection sanitization.
- **Vendor & Admin Dashboards:** Dedicated analytics view with revenue metrics, inventory tracking with low-stock alerts, order status state machine (`pending` &rarr; `processing` &rarr; `shipped` &rarr; `delivered`), user role governance, and an immutable transaction audit ledger.

---

## 2. System Architecture & Component Design

The platform adopts a decoupled three-tier architectural pattern:

```
+-------------------------------------------------------------------------+
|                              PRESENTATION TIER                          |
|                       React 18 Single Page Application                  |
|   - Catalog / Faceted Filters      - Shopping Cart / Wishlist           |
|   - Product Details & Reviews      - Checkout & Payment Sandbox         |
|   - Vendor & Admin Analytics       - Responsive Desktop/Mobile Layout   |
+-------------------------------------------------------------------------+
                                    |
                         HTTPS / JSON REST APIs
                                    |
+-------------------------------------------------------------------------+
|                               APPLICATION TIER                          |
|                            Node.js / Express Server                     |
|   - Auth & Session Guard (JWT)     - Order Service & Stock Lock         |
|   - Role Gatekeeper (RBAC)         - Payment Gateway Service (Stripe)   |
|   - Rate Limiter & Sanitize        - Analytics Aggregation Engine       |
+-------------------------------------------------------------------------+
                                    |
                            Mongoose ODM (BSON)
                                    |
+-------------------------------------------------------------------------+
|                                DATABASE TIER                            |
|                          MongoDB Document Store                         |
|   - Users (Buyers, Sellers, Admins)   - Orders & Status Transitions     |
|   - Products & Compound Indexes       - Transactions Ledger             |
|   - Verified Purchase Reviews         - Field-Level Encrypted PII       |
+-------------------------------------------------------------------------+
```

### Decoupled vs. Unified Deployment Modes
The architecture supports two deployment topologies:
1. **Unified Single-Service (Monolith Mode):** Express statically hosts the built React distribution (`client/dist`) via `SERVE_CLIENT=true`, providing zero-config deployment on platform services such as Render, AWS App Runner, or Heroku.
2. **Decoupled Tier (Micro-Frontend / Jamstack Mode):** React frontend hosted on Vercel or Netlify; Express API hosted on AWS EC2 or Render backend with Cross-Origin Resource Sharing (CORS) whitelisting.

---

## 3. Database Modeling & Data Integrity

The data layer is modelled using Mongoose ODM on MongoDB. Five primary collections govern the domain:

### 3.1. Users Collection (`User.js`)
- **Credentials & Identity:** `name` (String, required), `email` (String, unique, lowercase), `password` (bcrypt hash, `select: false`), `role` (`'buyer' | 'seller' | 'admin'`).
- **Encrypted Personal Data:** `phone`, `address.line1`, `address.phone` are encrypted on write and decrypted on read via AES-256-GCM setters and getters.
- **Vendor Profile:** `storeName`, `storeDescription`.
- **User States:** `isActive` (Boolean flag allowing administrative suspension), `passwordChangedAt` (Date used to invalidate existing JWT tokens upon credential reset).
- **Embedded Lists:** `cart` (product references + quantities), `wishlist` (array of product ObjectIds).

### 3.2. Products Collection (`Product.js`)
- **Metadata:** `seller` (Ref User, indexed), `name`, `description`, `category` (enum of 9 marketplace domains), `brand`, `images` (array of URLs).
- **Economics & Stock:** `price` (Number, min 0), `stock` (Integer, min 0), `lowStockThreshold` (Integer, default 5), `sold` (cumulative sales counter).
- **Reputation Aggregate:** `rating` (0–5), `numReviews` (Integer).
- **Indexing:**
  - Compound text index on `{ name: 'text', description: 'text', brand: 'text' }`.
  - Single field indexes on `category`, `price`, `rating`, `seller`.

### 3.3. Orders Collection (`Order.js`)
- **Parties:** `user` (Buyer reference), `items` (array containing product ID, seller ID, name snapshot, price snapshot, quantity).
- **Fulfilment Status:** Enum `['pending', 'processing', 'shipped', 'delivered', 'cancelled']`.
- **Audit History:** `statusHistory` records each state transition with timestamp and operational note.
- **Logistics:** `trackingNumber` (assigned by courier upon dispatch), `shippingAddress` (encrypted line1 and phone).
- **Financial Breakdown:** `itemsTotal`, `shippingFee` ($5 flat or $0 when over $100), `tax` (5% flat rate), `total`, `currency`.

### 3.4. Reviews Collection (`Review.js`)
- **Constraints:** Unique compound index `{ product: 1, user: 1 }` prevents duplicate review submissions by the same customer.
- **Verification:** `verifiedPurchase` boolean flag, computed by checking whether the reviewing user has a `delivered` order containing the product.
- **Static Recalculation:** MongoDB aggregation pipeline computes real-time arithmetic average and count on the product document upon review creation, update, or deletion.

### 3.5. Transactions Collection (`Transaction.js`)
- Immutable financial record storing `order`, `user`, `provider` (`stripe`, `stripe-demo`, `cod`), `type` (`payment`, `refund`), `amount`, `status` (`pending`, `succeeded`, `failed`), and external gateway transaction reference.

---

## 4. RESTful API Architecture & Endpoints

All endpoints adhere to REST conventions, returning standard JSON payloads and HTTP status codes (200, 201, 204, 400, 401, 403, 404, 409, 429, 500).

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| `POST` | `/api/auth/register` | Public | Account creation (Buyer or Seller) |
| `POST` | `/api/auth/login` | Public | Credential verification & JWT issuance |
| `GET` | `/api/auth/me` | Authenticated | Retrieve current user profile |
| `PUT` | `/api/auth/me` | Authenticated | Update name, shipping address, store data |
| `PUT` | `/api/auth/me/password` | Authenticated | Rotate password & invalidate old tokens |
| `GET` | `/api/products` | Public | Filtered catalog search, sorting, pagination |
| `GET` | `/api/products/categories` | Public | Department listing with active item counts |
| `GET` | `/api/products/:id` | Public | Product specifications, stock & vendor info |
| `POST` | `/api/products` | Seller/Admin | Publish new marketplace listing |
| `PUT` | `/api/products/:id` | Owner/Admin | Modify listing parameters |
| `PATCH` | `/api/products/:id/stock` | Owner/Admin | Adjust inventory level |
| `DELETE` | `/api/products/:id` | Owner/Admin | Soft/hard delete product listing |
| `GET` | `/api/products/:id/reviews` | Public | Customer reviews & star scores |
| `POST` | `/api/products/:id/reviews` | Buyer | Submit rating & commentary |
| `GET` | `/api/cart` | Authenticated | Retrieve cart with live pricing |
| `POST` | `/api/cart` | Authenticated | Add product line (stock validated) |
| `PUT` | `/api/cart/:productId` | Authenticated | Update quantity |
| `DELETE` | `/api/cart/:productId` | Authenticated | Remove item line |
| `GET` | `/api/wishlist` | Authenticated | Retrieve saved items |
| `POST` | `/api/wishlist/:productId` | Authenticated | Save item to wishlist |
| `POST` | `/api/orders` | Buyer | Place order & reserve stock |
| `GET` | `/api/orders/mine` | Buyer | Retrieve past order history |
| `GET` | `/api/orders/:id` | Authorized | Order invoice & real-time delivery status |
| `POST` | `/api/orders/:id/cancel` | Buyer/Admin | Cancel order, restock inventory & refund |
| `POST` | `/api/orders/:id/pay` | Buyer | Re-initiate online payment |
| `GET` | `/api/dashboard/analytics` | Seller/Admin | Revenue, sales trends, inventory health |
| `GET` | `/api/dashboard/products` | Seller/Admin | Vendor product catalog & stock alerts |
| `GET` | `/api/dashboard/orders` | Seller/Admin | Vendor orders & fulfillment actions |
| `PATCH` | `/api/dashboard/orders/:id/status`| Seller/Admin | Advance fulfillment state |
| `GET` | `/api/dashboard/users` | Admin | System user administration |
| `PATCH` | `/api/dashboard/users/:id` | Admin | Role update & account suspension |
| `GET` | `/api/dashboard/transactions` | Admin | Financial ledger inspection |

---

## 5. Security, Cryptography & Vulnerability Protection

The platform implements security in-depth to protect against the OWASP Top 10 vulnerabilities:

### 5.1. Authentication & Session Security
- **JSON Web Tokens (JWT):** Signed using HMAC-SHA256 (`HS256`) with secret key validation. Tokens convey `id` and `role`.
- **Token Invalidation on Password Change:** The user document tracks `passwordChangedAt`. If a token was issued prior to a password change, request rejection occurs automatically with code 401.
- **Salted Password Hashing:** User passwords are encrypted with bcrypt utilizing 12 rounds of work factor salt. Plaintext passwords are never saved.

### 5.2. Field-Level Symmetric Encryption for PII
In accordance with GDPR and data protection principles, sensitive buyer contact details (`phone`, `address.line1`) are encrypted at rest using **AES-256-GCM**:
- An initialization vector (IV) is uniquely generated per record (`crypto.randomBytes(12)`).
- An authentication tag (`cipher.getAuthTag()`) guarantees ciphertext integrity and detects tampering.
- Stored format: `iv.authTag.ciphertext` in hexadecimal encoding.

### 5.3. Injection Mitigation
- **NoSQL Injection:** Custom `sanitize` middleware recursively strips any object keys containing MongoDB operators (`$`) or path delimiters (`.`).
- **Strict Query Enforcement:** `mongoose.set('strictQuery', true)` ensures unspecified query parameters are discarded.
- **Input Validation:** Zod schemas rigorously type-check all incoming request params, query strings, and request bodies prior to route execution.

### 5.4. Rate Limiting & Denial of Service Protection
- Global rate limiter on `/api/*`: 1,000 requests per 15-minute window in production.
- Tightened auth limiter on `/api/auth/*`: 20 requests per 15-minute window to neutralize brute-force credential stuffing attacks.

### 5.5. HTTP Headers & Transport Security
- **Helmet Middleware:** Configures Content Security Policy (CSP), HTTP Strict Transport Security (HSTS), X-Content-Type-Options, and Frameguard (clickjacking prevention).
- `app.disable('x-powered-by')` conceals Express framework fingerprinting.

---

## 6. Payment Gateway Integration & Transaction Ledger

The application implements a resilient, multi-gateway payment architecture satisfying Requirement 2:

### 6.1. Supported Payment Gateways & Options
The marketplace supports online payment gateways alongside offline settlement:
1. **Credit / Debit Cards via Stripe Gateway:** Card payments processed via Stripe Checkout sessions or simulated test vectors.
2. **PayPal Gateway:** Digital wallet and Express Checkout integration (`paypal` / `paypal-demo`).
3. **Razorpay Gateway:** Multi-channel payments supporting UPI virtual IDs, QR codes, NetBanking, and domestic cards (`razorpay` / `razorpay-demo`).
4. **Cash on Delivery (COD):** Offline settlement upon physical receipt of goods.

### 6.2. Stripe Checkout Flow
1. **Session Creation:** When a customer selects credit card checkout, the server constructs a Stripe Checkout Session containing line item names, unit amounts, quantities, shipping fee, tax, and order metadata.
2. **Cryptographic Webhook Processing:** Stripe sends signed webhook events (`checkout.session.completed`) to `/api/payments/stripe/webhook`.
   - The route mounts `express.raw()` to verify the raw request buffer against `STRIPE_WEBHOOK_SECRET` using `stripe.webhooks.constructEvent()`.
   - Idempotent handler `markPaid()` safely marks the order as paid, advances fulfilment state to `processing`, and generates a Transaction ledger record.
3. **Redirect Fallback Verification:** If webhook delivery is delayed or inaccessible during local testing, client redirect hits `/api/payments/stripe/verify` with session ID to finalize payment state.

### 6.3. Built-in Multi-Gateway Sandbox Demo System
To facilitate local academic evaluation and offline defense without requiring third-party merchant API keys, the system includes interactive sandboxes for all gateways:
- The UI routes the buyer to the interactive Demo Gateway (`/payment/demo/:orderId`).
- **Stripe Card Simulation:** Examiners can test standard test vectors:
  - Standard Card `4242 ...`: Simulates successful card authorization.
  - Decline Test Card `4000 ... 0002`: Simulates card decline, triggering payment failure states.
- **PayPal Sandbox Simulation:** Simulates authenticated PayPal wallet capture with simulated buyer account credentials.
- **Razorpay Sandbox Simulation:** Simulates UPI / NetBanking authorization with simulated Virtual Payment Address (VPA).
- **Simulate Failure Button:** Evaluates system resilience under payment gateway rejection scenarios.

### 6.4. Cash on Delivery (COD) & Immutable Ledger
- Buyers can place orders without upfront payment.
- The order initializes with `paymentStatus = 'pending'`.
- Upon courier delivery (`status = 'delivered'`), the status handler automatically marks the payment as collected.
- Every payment attempt, settlement, and refund is written to the immutable `Transaction` collection for transparent financial auditing.

---

## 7. Multi-Vendor Marketplace Logic & Concurrency Control

### 7.1. Concurrency-Safe Inventory Reservation
A common failure mode in e-commerce systems is overselling inventory under concurrent checkouts. E-Market eliminates race conditions through atomic MongoDB document updates:
```javascript
const updated = await Product.findOneAndUpdate(
  { _id: line.product, isActive: true, stock: { $gte: line.quantity } },
  { $inc: { stock: -line.quantity, sold: line.quantity } },
  { new: true }
);
```
If any item in the cart lacks sufficient stock, all previously reserved lines in the batch are automatically released and a HTTP 409 Conflict is returned.

### 7.2. Multi-Seller Order Partitioning
A single customer order may contain products from multiple independent vendors:
- In the administrative view, administrators see the entire multi-vendor order.
- In the seller portal, the server automatically filters `order.items` so that vendors only see their own order lines and computed subtotal, preserving vendor confidentiality.

### 7.3. Fulfillment State Machine
Fulfilment strictly progresses along valid forward transitions:
- `pending` &rarr; `processing` &rarr; `shipped` &rarr; `delivered`
- Cancellation is permitted only from `pending` or `processing`. Upon cancellation, inventory is automatically restored to the seller's stock, and online payments trigger automated refund records in the transaction ledger.

---

## 8. Front-End Engineering & User Experience

The front-end client is built with React 18 and a modular component design:

### 8.1. State Architecture
- `AuthContext`: Centralized authentication store managing token storage, profile re-synchronization, and role permissions.
- `CartWishlistContext`: Real-time cart state, line total calculations, shipping eligibility evaluation, and wishlist persistence.
- Single Page Navigation: Smooth client-side router synchronizing with the browser History API (`pushState` and `popstate`).

### 8.2. Component Hierarchy
- `App.jsx`
  - `DemoLoginBar`: Evaluator utility providing 1-click authentication as Buyer, Seller, or Admin.
  - `Navbar`: Live search input, department navigation, badge notification counters, and role-aware dropdown.
  - Page Views: `CatalogPage`, `ProductDetailPage`, `CartPage`, `CheckoutPage`, `DemoPaymentPage`, `OrderDetailsPage`, `OrdersHistoryPage`, `WishlistPage`, `ProfilePage`, `DashboardPage`.
  - Global `Toast`: Real-time feedback alerts for user actions.
  - Accessible `Modal`: Reusable modal dialogs for product editing, stock increments, and status changes.

---

## 9. Deployment, Cloud Infrastructure & Scalability

### 9.1. Environment Configuration
Configuration is externalized into environment variables (`.env`):
- `PORT`, `NODE_ENV`, `MONGO_URI`, `JWT_SECRET`, `ENCRYPTION_KEY`, `CLIENT_URL`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `SERVE_CLIENT`.

### 9.2. Containerization Strategy (Docker)
The application can be containerized using a multi-stage Docker build:
```dockerfile
# Production Dockerfile
FROM node:18-alpine AS runner
WORKDIR /app
COPY package*.json ./
COPY server ./server
COPY client/dist ./client/dist
RUN cd server && npm install --omit=dev
ENV NODE_ENV=production
ENV SERVE_CLIENT=true
EXPOSE 5000
CMD ["node", "server/src/index.js"]
```

### 9.3. Cloud Provider Targets
- **AWS:** ECS / Fargate container service with MongoDB Atlas and CloudFront CDN.
- **Render / Heroku:** Single Web Service hosting the Node.js process with `SERVE_CLIENT=true`.
- **Vercel + Atlas:** Front-end deployed to Vercel Serverless Edge Network, backend API deployed on AWS Elastic Beanstalk or Render.

---

## 10. Verification, Testing & Quality Assurance

The codebase includes an automated Jest integration test suite in `server/tests/`:
- `auth.test.js`: Verifies registration, password validation rules, JWT issuance, profile updates, and credential collision handling.
- `products.test.js`: Validates catalog filtering, price range boundaries, text search, pagination, and seller ownership authorization.
- `orders.test.js`: Exercises stock reservation, atomic rollbacks on stock depletion, Stripe vs COD checkout flows, and cancellations.
- `dashboard.test.js`: Asserts vendor scoping, analytics calculations, order status transitions, and administrative privilege escalation guards.

---
*Report submitted for ICT 6112: Advanced Web Programming final evaluation.*
