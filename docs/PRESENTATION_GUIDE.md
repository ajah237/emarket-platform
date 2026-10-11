# ICT 6112: 3-Minute Presentation Guide & Defense Script
**Course Title:** Advanced Web Programming (ICT 6112)  
**Instructor:** Engr. Tanwi Nkiamboh  
**Examination Format:** 3-Minute Individual Presentation & Demonstration  

---

## 1. 3-Minute Presentation Script (Word-for-Word Guide)

### 0:00 - 0:45 | Slide 1–2: Introduction & Architecture
> *"Good day, Engr. Tanwi and colleagues. Today I present **E-Market**, a full-stack multi-vendor e-commerce platform built with React 18, Node.js Express, and MongoDB.*  
> *The system addresses three critical marketplace challenges: seamless interactions between independent buyers and sellers, versatile payment processing integrating Stripe, PayPal, Razorpay, and Cash on Delivery, and concurrency-safe inventory management.*  
> *Our architecture uses a decoupled three-tier pattern. On the client, React delivers a responsive Single Page Application with faceted filtering. On the backend, Express exposes a RESTful API with Zod validation, role-based access control, and stateless JWT sessions."*

### 0:45 - 1:30 | Slide 3–4: Security & Concurrency Innovations
> *"Security was designed in-depth: user passwords use salted bcrypt hashing, while sensitive Personally Identifiable Information—such as buyer phone numbers and delivery street addresses—is encrypted at rest using AES-256-GCM.*  
> *To eliminate overselling during flash sales, order placement uses atomic MongoDB condition updates: stock is checked and decremented in a single atomic database operation. If any line in a multi-item cart is unavailable, the transaction rolls back cleanly.*  
> *Payment gateways integrate production Stripe Checkout with cryptographic webhook signatures, multi-gateway sandboxes for Stripe, PayPal, and Razorpay, as well as Cash on Delivery."*

### 1:30 - 2:30 | Live Demonstration (60 Seconds Walkthrough)
> *(Action 1: Click "Buyer (Brenda)" on the top demo bar)*  
> *"Here, as a buyer, I browse the catalog, filter by Electronics, and view real-time ratings. I add a smartphone to my cart, proceed to checkout, and select Card payment.*  
> *(Action 2: Complete payment in Demo Gateway)*  
> *The order is confirmed with real-time status tracking.*  
> *(Action 3: Click "Seller (Grace Tech)" on the top demo bar)*  
> *Switching to the seller portal, Grace instantly sees her live analytics, inventory health, and can update the order status from Processing to Shipped with a tracking code.*  
> *(Action 4: Click "Admin (Site Admin)")*  
> *Finally, the site administrator has oversight across all vendors, customer accounts, and an immutable transaction audit ledger."*

### 2:30 - 3:00 | Slide 5: Cloud Deployment & Conclusion
> *"For deployment, E-Market supports both a unified single-service Docker container ready for cloud deployment on Render or AWS, as well as a decoupled Jamstack setup on Vercel.*  
> *In conclusion, E-Market demonstrates a scalable, secure, and production-ready implementation fulfilling all 7 project requirements. Thank you, and I welcome your questions."*

---

## 2. Slide Deck Outline (8 Structured Slides)

### Slide 1: Title & Overview
- **Title:** E-Market — Full-Stack Multi-Vendor E-Commerce Platform
- **Candidate Name & Matricule**
- **Course:** ICT 6112: Advanced Web Programming | Instructor: Engr. Tanwi Nkiamboh
- **Tech Stack:** React 18 &bull; Express.js &bull; MongoDB / Mongoose &bull; Stripe API

### Slide 2: System Architecture
- Three-tier decoupled REST architecture
- React SPA &bull; Express REST Services &bull; MongoDB Document Store
- Support for both Monolith (single container) and Jamstack (Vercel + Cloud API)

### Slide 3: Core Features Breakdown
- **Buyers:** Faceted search & catalog filtering, Shopping Cart, Wishlist, Multi-option checkout, Verified purchase reviews
- **Sellers:** Vendor storefront, Inventory management, Low stock alerts, Order fulfillment pipeline
- **Administrators:** Marketplace-wide sales analytics, User account governance, Transaction ledger

### Slide 4: Security Engineering
- **Stateless Authentication:** JWT with HS256 and automatic invalidation on password change
- **PII Data Encryption:** AES-256-GCM symmetric encryption for delivery addresses and telephone numbers
- **Vulnerability Shields:** Helmet CSP, Express rate limiters against brute-force, recursive NoSQL injection sanitizers

### Slide 5: Payments & Inventory Concurrency
- **Multi-Gateway Payment Integration:** Stripe Checkout API, PayPal digital wallet, Razorpay UPI/NetBanking, and Cash on Delivery
- **Interactive Sandbox & Webhooks:** Cryptographic raw-body webhook signature verification (`checkout.session.completed`) and live test vectors (`4242...` card, PayPal approval, UPI simulation, decline test)
- **Atomic Stock Reservation:** Race-condition-free inventory allocation via conditional MongoDB updates

### Slide 6: Vendor & Admin Dashboards
- Aggregated 30-day analytics: Gross revenue, Paid orders count, Average Order Value, Top selling products
- Order fulfillment state machine: `pending` &rarr; `processing` &rarr; `shipped` &rarr; `delivered`
- Scoped vendor access: multi-seller orders are partitioned so sellers only view their own items

### Slide 7: Cloud Deployment & DevOps
- Docker multi-stage containerization
- Target platforms: AWS ECS / App Runner, Render, Vercel, and MongoDB Atlas
- Centralized configuration via environment variables

### Slide 8: Summary & Demonstration
- Complete test suite: Unit and integration tests covering auth, catalog, orders, and dashboards
- Academic requirement satisfaction: 100% of Front-end, Back-end, Database, Admin, Security, Features, and Deployment criteria

---

## 3. Anticipated Defense Questions & Model Answers

### Q1: *"How does your application prevent race conditions if two customers buy the last item simultaneously?"*
> **Answer:**  
> *"We do not rely on in-memory checks. Instead, we use MongoDB's atomic `findOneAndUpdate` with a query filter condition `{ _id: id, stock: { $gte: quantity } }` and `$inc: { stock: -quantity }`. Because MongoDB executes document updates atomically at the storage engine level (WiredTiger), only the first transaction succeeds. The second receives null, triggers an automatic rollback of any previously reserved items, and returns a 409 Conflict."*

### Q2: *"How do you handle sensitive customer information like telephone numbers and street addresses?"*
> **Answer:**  
> *"Customer delivery details are protected using field-level AES-256-GCM encryption before writing to the database. We generate a cryptographic 12-byte initialization vector and an authentication tag. Even if the database files were compromised, the phone numbers and street addresses cannot be read without the server's master encryption key."*

### Q3: *"How does Stripe communication work when running on local development without a public URL?"*
> **Answer:**  
> *"We implemented a dual strategy. In production with a public URL, Stripe sends signed webhook events verified with `stripe.webhooks.constructEvent()`. For local testing or marking environments without public webhooks, we implemented both a redirect verification endpoint and an interactive Demo Sandbox that accepts official test card numbers and mirrors the exact same fulfillment flow."*

### Q4: *"Can a seller see items ordered from another seller in a combined cart?"*
> **Answer:**  
> *"No. The `/api/dashboard/orders` route applies seller scoping. While administrators can view the complete order, sellers have their order view dynamically filtered on the server to only include order lines where `item.seller` matches their user ID, and their subtotal is recomputed exclusively for their products."*
