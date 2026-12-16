FROM node:22-alpine AS builder
WORKDIR /app

ARG VITE_API_BASE_URL=http://localhost:3001
ENV VITE_API_BASE_URL=${VITE_API_BASE_URL}

COPY package.json tsconfig.base.json ./
COPY packages/domain/package.json ./packages/domain/
COPY apps/backend/package.json ./apps/backend/
COPY apps/frontend/package.json ./apps/frontend/

RUN npm install --include-workspace-root --workspace=@magpies-hoard/domain --workspace=@magpies-hoard/frontend

COPY packages/domain ./packages/domain
COPY apps/frontend ./apps/frontend

RUN npm --workspace=@magpies-hoard/domain run build
RUN npm --workspace=@magpies-hoard/frontend run build

FROM nginx:1.27-alpine AS runner
COPY apps/frontend/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/apps/frontend/dist /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
