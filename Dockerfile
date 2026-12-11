# ==============================================================================
# Stage 1: Dependencies Resolution (deps)
# ==============================================================================
FROM node:22-bookworm-slim AS deps
WORKDIR /app

# Copy root manifest and workspace package descriptors for dependency caching
COPY package.json package-lock.json* ./
COPY packages/shared/package.json ./packages/shared/
COPY packages/server/package.json ./packages/server/
COPY packages/web/package.json ./packages/web/

# Install all monorepo dependencies (including devDependencies required for build)
RUN npm ci --ignore-scripts || npm install --ignore-scripts

# ==============================================================================
# Stage 2: Compilation & Asset Bundling (builder)
# ==============================================================================
FROM node:22-bookworm-slim AS builder
WORKDIR /app

# Bring installed dependencies from deps stage
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/packages/shared/node_modules ./packages/shared/node_modules
COPY --from=deps /app/packages/server/node_modules ./packages/server/node_modules
COPY --from=deps /app/packages/web/node_modules ./packages/web/node_modules

# Copy project configuration and workspace sources
COPY package.json tsconfig.json ./
COPY packages/shared ./packages/shared
COPY packages/server ./packages/server
COPY packages/web ./packages/web

# Build shared library, server TypeScript, and web client Vite bundle
ENV NODE_ENV=production
RUN npm run build

# Prune devDependencies to keep production node_modules minimal
RUN npm prune --omit=dev

# ==============================================================================
# Stage 3: Production Runtime Sandbox (runner)
# ==============================================================================
FROM node:22-bookworm-slim AS runner
WORKDIR /app

# Install curl for container healthcheck probe and cleanup package cache
RUN apt-get update && \
    apt-get install -y --no-install-recommends curl && \
    rm -rf /var/lib/apt/lists/*

# Set production environment variables
ENV NODE_ENV=production \
    PORT=3001 \
    WORKSPACE_ROOT=/workspace

# Create application and workspace directories
RUN mkdir -p /app/.gsd-viz /workspace && \
    chown -R node:node /app /workspace

# Copy pruned production dependencies from builder stage
COPY --from=builder --chown=node:node /app/node_modules ./node_modules
COPY --from=builder --chown=node:node /app/package.json ./package.json

# Copy compiled artifacts and package descriptors for shared
COPY --from=builder --chown=node:node /app/packages/shared/package.json ./packages/shared/package.json
COPY --from=builder --chown=node:node /app/packages/shared/dist ./packages/shared/dist

# Copy compiled artifacts and package descriptors for server
COPY --from=builder --chown=node:node /app/packages/server/package.json ./packages/server/package.json
COPY --from=builder --chown=node:node /app/packages/server/dist ./packages/server/dist

# Copy compiled static web bundle and package descriptors for web
COPY --from=builder --chown=node:node /app/packages/web/package.json ./packages/web/package.json
COPY --from=builder --chown=node:node /app/packages/web/dist ./packages/web/dist

# Drop root privileges and run as unprivileged node user
USER node

# Expose standard production port
EXPOSE 3001

# Healthcheck checking /api/health endpoint
HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD curl -f http://localhost:3001/api/health || node -e "fetch('http://localhost:3001/api/health').then(r => r.ok ? process.exit(0) : process.exit(1))"

# Start production server
CMD ["node", "packages/server/dist/index.js"]
