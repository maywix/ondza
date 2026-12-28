# =============================================================================
# TRUCWAX — Multi-stage Production Dockerfile
# Builds React PWA + Express API + SQLite + FFmpeg into one lightweight image.
# =============================================================================

FROM node:22-bookworm-slim AS builder

RUN apt-get update && apt-get install -y --no-install-recommends \
    python3 make g++ \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Install server deps
COPY server/package*.json ./server/
RUN npm ci --prefix server

# Install web deps
COPY web/package*.json ./web/
RUN npm ci --prefix web

# Copy sources and build both
COPY server ./server
COPY web ./web
RUN npm run build --prefix web && npm run build --prefix server

# -----------------------------------------------------------------------------
# Final runtime image
# -----------------------------------------------------------------------------
FROM node:22-bookworm-slim AS runner

RUN apt-get update && apt-get install -y --no-install-recommends \
    ffmpeg ca-certificates curl \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000
ENV DATA_DIR=/app/data

# Copy production server deps + compiled server + compiled web
COPY server/package*.json ./server/
COPY --from=builder /app/server/node_modules ./server/node_modules
COPY --from=builder /app/server/dist ./server/dist
COPY --from=builder /app/web/dist ./web/dist

RUN mkdir -p /app/data/audio /app/data/covers /app/data/avatars

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD curl -fsS http://127.0.0.1:3000/api/health || exit 1

CMD ["node", "server/dist/index.js"]
