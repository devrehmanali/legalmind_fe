# ============================================================================
# Multi-stage Dockerfile for Next.js Application (NPM)
# ============================================================================

FROM node:22-alpine AS base

# ============================================================================
# Stage 1: Install Dependencies
# ============================================================================
FROM base AS deps

WORKDIR /app

COPY package.json package-lock.json* ./
RUN npm ci --legacy-peer-deps || npm ci

# ============================================================================
# Stage 2: Build Application
# ============================================================================
FROM base AS builder

WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY . .

# ===================== BUILD-TIME ARGS =====================
ARG NODE_ENV=production
ARG NEXT_PUBLIC_PROXY_URL
ARG NEXT_PUBLIC_BACKEND_URL
ARG NEXT_PUBLIC_ENVIRONMENT
ARG NEXT_PUBLIC_APP_VERSION
ARG BUILD_TIME
ARG VCS_REF

# ===================== BUILD-TIME ENVS =====================
ENV NODE_ENV=$NODE_ENV \
    NEXT_PUBLIC_PROXY_URL=$NEXT_PUBLIC_PROXY_URL \
    NEXT_PUBLIC_BACKEND_URL=$NEXT_PUBLIC_BACKEND_URL \
    NEXT_PUBLIC_ENVIRONMENT=$NEXT_PUBLIC_ENVIRONMENT \
    NEXT_PUBLIC_APP_VERSION=$NEXT_PUBLIC_APP_VERSION \
    NEXT_TELEMETRY_DISABLED=1 \
    SKIP_ENV_VALIDATION=1

# Optional sanity check (remove after first success)
# RUN echo "BACKEND=$NEXT_PUBLIC_BACKEND_URL" \
#  && echo "PROXY=$NEXT_PUBLIC_PROXY_URL"

RUN npm run build

# ============================================================================
# Stage 3: Production Runtime
# ============================================================================
FROM base AS runner

RUN apk add --no-cache dumb-init curl

WORKDIR /app

ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    HOSTNAME=0.0.0.0 \
    PORT=3000

RUN addgroup -g 1001 -S nodejs \
 && adduser -S nextjs -u 1001

COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder --chown=nextjs:nodejs /app/public ./public

USER nextjs

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
  CMD curl -f http://localhost:3000/ || exit 1

LABEL org.opencontainers.image.title="Islamic AI Frontend" \
      org.opencontainers.image.version="${NEXT_PUBLIC_APP_VERSION:-0.1.0}" \
      org.opencontainers.image.created="${BUILD_TIME:-unknown}" \
      org.opencontainers.image.revision="${VCS_REF:-unknown}" \
      org.opencontainers.image.description="Islamic AI Frontend - Next.js application" \
      org.opencontainers.image.source="https://github.com/mzm-moazam/islamic_ai_frontend"

ENTRYPOINT ["dumb-init", "--"]
CMD ["node", "server.js"]
