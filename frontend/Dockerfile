# syntax=docker/dockerfile:1

# ---- Deps stage ----
# Install-only stage, reused by both the production "build" stage below and by
# docker-compose.dev.yml (which targets "deps" directly and runs the Vite dev
# server via bind mounts instead of producing a static build).
FROM node:18-alpine AS deps
WORKDIR /app

# Same workspace-root pattern as the backend services: root manifests + this workspace's
# package.json so npm ci resolves against the single root package-lock.json.
COPY package.json package-lock.json ./
COPY frontend/package.json ./frontend/package.json
RUN npm ci --workspace=frontend --include-workspace-root
COPY frontend ./frontend

# ---- Build stage (production static bundle) ----
FROM deps AS build
WORKDIR /app/frontend

# Build-time API/socket URLs. These are baked into the static JS bundle by Vite, so they
# must point at addresses reachable from the USER'S BROWSER (the host machine), not at
# Docker-internal service names. Defaults match the ports docker-compose publishes to the host.
ARG VITE_API_URL=/api
ARG VITE_SOCKET_URL=http://localhost:3006
ENV VITE_API_URL=$VITE_API_URL
ENV VITE_SOCKET_URL=$VITE_SOCKET_URL

RUN npm run build

# ---- Runtime stage ----
FROM nginx:1.27-alpine AS runtime

COPY frontend/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/frontend/dist /usr/share/nginx/html

EXPOSE 80

HEALTHCHECK --interval=15s --timeout=5s --start-period=10s --retries=5 \
  CMD wget -qO- http://localhost:80 >/dev/null 2>&1 || exit 1

CMD ["nginx", "-g", "daemon off;"]
