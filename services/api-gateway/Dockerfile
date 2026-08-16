# syntax=docker/dockerfile:1

# ---- Base ----
# Pinned, slim Node 18 image (matches "engines": { "node": ">=18.0.0" } in package.json)
FROM node:18-alpine AS base
WORKDIR /app

# ---- Dependencies ----
# This is an npm-workspaces monorepo (root package.json lists "shared", "services/*", "frontend"
# as workspaces, and there is a single root package-lock.json). For workspace symlinking and the
# lockfile to resolve correctly, npm ci must run from the repo root with the root manifests present,
# not from inside services/api-gateway alone.
FROM base AS deps
COPY package.json package-lock.json ./
COPY shared/package.json ./shared/package.json
COPY services/api-gateway/package.json ./services/api-gateway/package.json
# Install only what's needed to run api-gateway + its workspace dependency (@stock-sim/shared).
# --omit=dev keeps the image lean (no nodemon/test tooling) and --workspace scopes the install.
RUN npm ci --omit=dev --workspace=api-gateway --workspace=@stock-sim/shared --include-workspace-root

# ---- Runtime ----
FROM base AS runtime
ENV NODE_ENV=production
# Run as the non-root "node" user baked into the official image instead of root.
USER node
WORKDIR /app

COPY --chown=node:node --from=deps /app/node_modules ./node_modules
COPY --chown=node:node --from=deps /app/package.json ./package.json
COPY --chown=node:node shared ./shared
COPY --chown=node:node services/api-gateway ./services/api-gateway

WORKDIR /app/services/api-gateway

EXPOSE 3000

# Relies on the service's own GET /health route (services/api-gateway/src/index.js).
# Node 18's built-in fetch keeps this check dependency-free (no curl/wget needed in the image).
HEALTHCHECK --interval=15s --timeout=5s --start-period=15s --retries=5 \
  CMD node -e "fetch('http://localhost:3000/health').then(r=>{if(r.status!==200)process.exit(1)}).catch(()=>process.exit(1))"

CMD ["node", "src/index.js"]

# ---- Dev (live reload) ----
# Used by docker-compose.dev.yml. Installs devDependencies and uses "npm run dev"
# (node --watch src/index.js) for live reload. Source is bind-mounted at runtime by
# the dev compose override, so the COPY below mainly matters if the stage is run
# without that override.
FROM base AS dev
ENV NODE_ENV=development
WORKDIR /app
COPY package.json package-lock.json ./
COPY shared/package.json ./shared/package.json
COPY services/api-gateway/package.json ./services/api-gateway/package.json
RUN npm ci --workspace=api-gateway --workspace=@stock-sim/shared --include-workspace-root
COPY shared ./shared
COPY services/api-gateway ./services/api-gateway
WORKDIR /app/services/api-gateway
EXPOSE 3000
CMD ["npm", "run", "dev"]
