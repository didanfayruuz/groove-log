# syntax=docker/dockerfile:1

# ---------- Stage 1: Install seluruh dependencies (termasuk devDeps untuk kompilasi TS) ----------
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

# ---------- Stage 2: Build TypeScript ke JavaScript CommonJS (dist/) ----------
FROM node:22-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY package.json package-lock.json tsconfig.json tsconfig.build.json ./
COPY src ./src
RUN npm run build

# ---------- Stage 3: Production Runner yang ramping & non-root ----------
FROM node:22-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=4000

COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

# Salin hasil build dengan kepemilikan non-root user `node`
COPY --from=builder --chown=node:node /app/dist ./dist

USER node

EXPOSE 4000

# Healthcheck ringan menggunakan fetch bawaan Node 22; menghormati variabel PORT dinamis dari Railway/Render
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 4000) + '/api/health').then((r) => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["node", "dist/server.js"]