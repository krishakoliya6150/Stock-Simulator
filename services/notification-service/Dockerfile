# syntax=docker/dockerfile:1

# ---- Base ----
FROM node:18-alpine AS base
WORKDIR /app

# ---- Dependencies ----
# npm-workspaces monorepo: install from the repo root so the single root package-lock.json
# resolves and @stock-sim/shared is symlinked into node_modules correctly.
FROM base AS deps
COPY package.json package-lock.json ./
COPY shared/package.json ./shared/package.json
COPY services/notification-service/package.json ./services/notification-service/package.json
RUN npm ci --omit=dev --workspace=notification-service --workspace=@stock-sim/shared --include-workspace-root

# ---- Runtime ----
FROM base AS runtime
ENV NODE_ENV=production
USER node
WORKDIR /app

COPY --chown=node:node --from=deps /app/node_modules ./node_modules
COPY --chown=node:node --from=deps /app/package.json ./package.json
COPY --chown=node:node shared ./shared
COPY --chown=node:node services/notification-service ./services/notification-service

WORKDIR /app/services/notification-service

EXPOSE 3006

HEALTHCHECK --interval=15s --timeout=5s --start-period=15s --retries=5 \
  CMD node -e "fetch('http://localhost:3006/health').then(r=>{if(r.status!==200)process.exit(1)}).catch(()=>process.exit(1))"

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
COPY services/notification-service/package.json ./services/notification-service/package.json
RUN npm ci --workspace=notification-service --workspace=@stock-sim/shared --include-workspace-root
COPY shared ./shared
COPY services/notification-service ./services/notification-service
WORKDIR /app/services/notification-service
EXPOSE 3006
CMD ["npm", "run", "dev"]
