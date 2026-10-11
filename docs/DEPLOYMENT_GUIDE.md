# ICT 6112: Cloud Deployment & Infrastructure Guide

This guide details step-by-step procedures to deploy the E-Market multi-vendor platform to major cloud providers (Render, Vercel, Heroku, AWS, and Docker).

---

## Deployment Option 1: Unified Service on Render (Recommended)

Render offers free web services and managed MongoDB compatibility. With E-Market's built-in static serving (`SERVE_CLIENT=true`), the entire full-stack app runs as a single web service.

### Step 1: Push Repository to GitHub
```bash
git add .
git commit -m "feat: complete full-stack e-market application"
git push origin main
```

### Step 2: Create Web Service on Render
1. Log in to [dashboard.render.com](https://dashboard.render.com).
2. Click **New +** &rarr; **Web Service**.
3. Connect your GitHub repository.
4. Configure service settings:
   - **Name:** `emarket-app`
   - **Root Directory:** (leave empty or root)
   - **Environment:** `Node`
   - **Build Command:** `cd server && npm install`
   - **Start Command:** `cd server && npm start`
5. Add Environment Variables:
   - `NODE_ENV`: `production`
   - `SERVE_CLIENT`: `true`
   - `JWT_SECRET`: *(generate via `openssl rand -hex 32`)*
   - `ENCRYPTION_KEY`: *(generate via `openssl rand -hex 32`)*
   - `MONGO_URI`: *(MongoDB Atlas connection string, e.g. `mongodb+srv://user:pass@cluster.mongodb.net/emarket`)*
   - `CLIENT_URL`: `https://emarket-app.onrender.com`
   - `CORS_ORIGINS`: `https://emarket-app.onrender.com`
6. Click **Deploy Web Service**.

---

## Deployment Option 2: Decoupled Jamstack (Vercel + Cloud API)

This topology separates the React frontend (Vercel Edge Network) and Express backend (Node service).

### Frontend Deployment on Vercel:
1. Import repository in [vercel.com](https://vercel.com).
2. Set **Root Directory** to `client`.
3. Framework Preset: **Vite**.
4. Build Command: `npm run build`.
5. Output Directory: `dist`.
6. Environment Variables:
   - `VITE_API_URL`: URL of your backend API (e.g. `https://api.yourdomain.com`).
7. Deploy.

### Backend Deployment on Render / AWS:
1. Deploy `server/` with `SERVE_CLIENT=false`.
2. Add Vercel URL to `CORS_ORIGINS` and `CLIENT_URL`.

---

## Deployment Option 3: Docker Containerization

A complete Docker configuration is provided for containerized environments (AWS ECS, Google Cloud Run, DigitalOcean App Platform).

### Build & Run Locally with Docker:
```bash
# Build the Docker image
docker build -t emarket:latest .

# Run container with embedded database
docker run -p 5000:5000 \
  -e JWT_SECRET=prod-jwt-secret-key \
  -e ENCRYPTION_KEY=0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef \
  -e SERVE_CLIENT=true \
  emarket:latest
```

Open `http://localhost:5000` to access the full-stack application.

---

## Deployment Option 4: Heroku

```bash
# 1. Login to Heroku CLI
heroku login

# 2. Create app
heroku create emarket-app

# 3. Provision MongoDB Atlas Addon or set URI
heroku config:set MONGO_URI="mongodb+srv://..."
heroku config:set JWT_SECRET="$(openssl rand -hex 32)"
heroku config:set ENCRYPTION_KEY="$(openssl rand -hex 32)"
heroku config:set SERVE_CLIENT="true"
heroku config:set NODE_ENV="production"

# 4. Deploy code
git push heroku main

# 5. Open app
heroku open
```

---

## Configuration Reference Matrix

| Variable | Required in Prod? | Default / Example | Purpose |
|---|---|---|---|
| `PORT` | No | `5000` | Port for Express HTTP listener |
| `NODE_ENV` | Yes | `production` | Enables production security & logging |
| `MONGO_URI` | Yes (in prod) | Embedded memory DB | Connection string to MongoDB database |
| `JWT_SECRET` | Yes | 32-byte hex string | HMAC secret for signing user tokens |
| `ENCRYPTION_KEY` | Yes | 32-byte hex string | Key for AES-256-GCM field encryption |
| `CLIENT_URL` | Yes | `https://emarket.test` | Base URL used for Stripe redirects |
| `CORS_ORIGINS` | No | `CLIENT_URL` | Comma-separated list of allowed origins |
| `STRIPE_SECRET_KEY` | Optional | `sk_test_...` | Stripe API secret (demo mode if empty) |
| `STRIPE_WEBHOOK_SECRET` | Optional | `whsec_...` | Webhook verification signing secret |
| `SERVE_CLIENT` | No | `true` | Serves static React app from `/client/dist` |
| `AUTO_SEED` | No | `true` | Inserts demo users and products if DB is empty |
