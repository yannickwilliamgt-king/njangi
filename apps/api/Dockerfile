# API Njangi : Bun + ElysiaJS
# Construire depuis la racine du dépôt : docker build -f apps/api/Dockerfile .
FROM oven/bun:1.4-slim

WORKDIR /app
COPY package.json bun.lock ./
COPY apps/api/package.json apps/api/package.json
COPY apps/web/package.json apps/web/package.json
RUN bun install --frozen-lockfile --production --filter '@njangi/api'

COPY apps/api apps/api
WORKDIR /app/apps/api

ENV NODE_ENV=production \
    PORT=3001
USER bun
EXPOSE 3001

HEALTHCHECK --interval=30s --timeout=3s --start-period=10s \
  CMD bun -e "fetch('http://localhost:3001/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["bun", "src/index.ts"]
