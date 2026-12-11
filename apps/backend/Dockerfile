FROM node:22-alpine AS builder
WORKDIR /app

COPY package.json tsconfig.base.json ./
COPY packages/domain/package.json ./packages/domain/
COPY apps/backend/package.json ./apps/backend/
COPY apps/frontend/package.json ./apps/frontend/

RUN npm install --include-workspace-root --workspace=@magpies-hoard/domain --workspace=@magpies-hoard/backend

COPY packages/domain ./packages/domain
COPY apps/backend ./apps/backend
COPY specs/001-magpies-hoard/contracts/openapi.yaml ./specs/001-magpies-hoard/contracts/openapi.yaml

RUN npm --workspace=@magpies-hoard/domain run build
RUN npm --workspace=@magpies-hoard/backend run build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

COPY --from=builder /app/package.json ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/packages/domain/package.json ./packages/domain/
COPY --from=builder /app/packages/domain/dist ./packages/domain/dist
COPY --from=builder /app/apps/backend/package.json ./apps/backend/
COPY --from=builder /app/apps/backend/dist ./apps/backend/dist
COPY --from=builder /app/apps/backend/src/db/seed ./apps/backend/src/db/seed
COPY --from=builder /app/specs/001-magpies-hoard/contracts/openapi.yaml ./specs/001-magpies-hoard/contracts/openapi.yaml

EXPOSE 3001
CMD ["node", "apps/backend/dist/server.js"]
