# E-Market | Multi-Vendor E-Commerce Web Platform

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Node.js Version](https://img.shields.io/badge/Node.js-18+-green.svg)](https://nodejs.org/)
[![React Version](https://img.shields.io/badge/React-18-61dafb.svg)](https://react.dev/)

> **ICT 6112: Advanced Web Programming — Final Examination Project**  
> **Instructor:** Engr. Tanwi Nkiamboh &bull; **Academic Term:** Summer 2026

---

## Overview

**E-Market** is a full-stack e-commerce marketplace web application that enables buyers and sellers to interact seamlessly. Built to satisfy all seven project requirements of ICT 6112:

1. **Front-end (10 marks):** Interactive React product catalog with real-time search, faceted category/price/rating filtering, shopping cart, wishlist, responsive desktop and mobile design.
2. **Back-end (15 marks):** RESTful API with Node.js Express, data management, user accounts, order processing, and payment gateway integration (Stripe, PayPal, Razorpay, and Cash on Delivery).
3. **Database (5 marks):** MongoDB (Mongoose) storing user accounts, product specifications, orders, inventory, verified reviews, and immutable transaction history.
4. **Admin Dashboard (10 marks):** Dedicated panel for sellers and administrators to create, update, delete products, manage inventory with low-stock alerts, track customer orders, and analyze 30-day sales data.
5. **Security & Authentication (5 marks):** Stateless JWT sessions, salted bcrypt password hashing, field-level AES-256-GCM encryption for sensitive PII (delivery address & phone), Helmet CSP headers, and NoSQL injection defenses.
6. **Core Features (20 marks):** Registration/login, profile management, product browsing with multi-criteria filters, shopping cart, wishlist, order tracking with visual progress timeline, seller product management, and verified customer reviews.
7. **Deployment (5 marks):** Cloud-ready configuration for AWS, Vercel, Heroku, Render, and Docker.

---

## Demo Accounts (Pre-Seeded)

All demo accounts share the password: `Password123`

| Role | Account Email | Store / Name | Access Level |
|---|---|---|---|
| **Buyer** | `buyer@emarket.test` | Brenda Buyer | Shopping, wishlist, orders & reviews |
| **Seller** | `seller@emarket.test` | Grace Gadgets | Vendor catalog, inventory & fulfillment |
| **Admin** | `admin@emarket.test` | Site Admin | Full platform analytics, users & ledger |

*Note: The frontend includes a top "1-Click Role Switcher" bar for instant evaluation without typing credentials.*

---

## Quick Start Guide

### Option 1: Run with Node.js (Embedded Zero-Config Database)

No external MongoDB installation is required! An embedded MongoDB engine starts automatically if `MONGO_URI` is omitted.

```bash
# 1. Start the full-stack application (API + React UI served together)
cd server
npm start
```

Access the application in your browser at:  
👉 **http://localhost:5000**

### Option 2: Run with Docker Compose

```bash
docker-compose up --build
```

Access at:  
👉 **http://localhost:5000**

### Option 3: Separate Frontend Dev Server (Vite)

```bash
# Terminal 1: Backend API
cd server
npm run dev

# Terminal 2: React Frontend with Hot Module Replacement
cd client
npm install
npm run dev
```

Access frontend at: `http://localhost:5173` (proxies `/api` to `http://localhost:5000`).

---

## Running the Automated Test Suite

```bash
cd server
npm test
```

Executes comprehensive Jest test suites covering authentication, product catalog filters, order state machine, stock concurrency reservation, and administrative privilege controls.

---

## Documentation Deliverables

Detailed documentation for the ICT 6112 final examination is located in the `docs/` directory:

1. **[Academic Project Report](docs/PROJECT_REPORT.md):** 10-section technical report detailing system architecture, data dictionary, REST API specifications, encryption algorithms, payment lifecycles, and concurrency management.
2. **[3-Minute Presentation Guide](docs/PRESENTATION_GUIDE.md):** Word-for-word 3-minute oral presentation script, 8-slide deck outline, and live demo choreography.
3. **[Cloud Deployment Guide](docs/DEPLOYMENT_GUIDE.md):** Production deployment instructions for Render, Vercel, Heroku, AWS, and Docker.

---

## Repository Structure

```
├── client/
│   ├── dist/                 # Prebuilt production React SPA distribution
│   │   ├── index.html        # Production SPA entry point
│   │   └── assets/           # Bundled styles and executable app bundle
│   ├── src/                  # React modular source code
│   │   ├── api/client.js     # REST API client wrapper
│   │   ├── context/          # Auth and Cart/Wishlist context providers
│   │   ├── components/       # Reusable UI components (Navbar, Cards, Modals, Toasts)
│   │   ├── pages/            # Page views (Catalog, Detail, Cart, Checkout, Dashboard, Profile)
│   │   ├── App.jsx           # Master client router
│   │   ├── main.jsx          # Vite React entry point
│   │   └── index.css         # Modern responsive stylesheet
│   ├── package.json
│   └── vite.config.js
├── server/
│   ├── src/
│   │   ├── middleware/       # JWT auth guard, rate limiters, sanitize
│   │   ├── models/           # Mongoose schemas (User, Product, Order, Review, Transaction)
│   │   ├── routes/           # REST endpoints (auth, products, cart, orders, payments, dashboard)
│   │   ├── services/         # Order state machine, analytics aggregations, Stripe service
│   │   ├── utils/            # AES-256-GCM encryption & HTTP error helpers
│   │   ├── seed/             # Automated test data generator
│   │   ├── app.js            # Express app configuration & static server
│   │   ├── db.js             # MongoDB & embedded memory server manager
│   │   └── index.js          # Server entry point
│   ├── tests/                # Jest integration test suite
│   ├── .env.example
│   └── package.json
├── docs/
│   ├── PROJECT_REPORT.md     # Examination report
│   ├── PRESENTATION_GUIDE.md # 3-minute presentation script & slides
│   └── DEPLOYMENT_GUIDE.md   # Cloud deployment manuals
├── Dockerfile                # Production container specification
├── docker-compose.yml        # Multi-container local orchestration
├── CONTRIBUTING.md           # Contribution guidelines & PR process
├── LICENSE                   # MIT License specification
└── package.json              # Workspace root scripts
```

---

## Contributing

Contributions, bug reports, and feature requests are welcome!  
Please read our [Contributing Guidelines](CONTRIBUTING.md) before submitting a pull request or creating an issue.

---

## License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for complete details.

