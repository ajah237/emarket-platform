# Production Dockerfile for E-Market Multi-Vendor Application
FROM node:18-alpine AS base
WORKDIR /app

# Install dependencies in server
COPY server/package*.json ./server/
RUN cd server && npm install --omit=dev

# Copy application source code
COPY server ./server
COPY client/dist ./client/dist

ENV NODE_ENV=production
ENV PORT=5000
ENV SERVE_CLIENT=true

EXPOSE 5000

CMD ["node", "server/src/index.js"]
