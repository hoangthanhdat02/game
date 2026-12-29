# Stage 1: Base with pnpm
FROM node:22.14-alpine AS base
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
RUN corepack enable

# Stage 2: Install workspace dependencies & build shared + api
FROM base AS builder
WORKDIR /app

COPY package.json pnpm-workspace.yaml pnpm-lock.yaml tsconfig.base.json ./
COPY packages/shared/package.json ./packages/shared/package.json
COPY apps/api/package.json ./apps/api/package.json

RUN --mount=type=cache,id=pnpm-api,target=/pnpm/store pnpm install --frozen-lockfile --filter @cafe-spy/shared --filter @cafe-spy/api

COPY packages/shared ./packages/shared
COPY apps/api ./apps/api

RUN pnpm --filter @cafe-spy/shared build && pnpm --filter @cafe-spy/api build
RUN pnpm --filter @cafe-spy/api --prod deploy /prod/api

# Stage 3: Minimal non-root production runtime
FROM node:22.14-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=4567

COPY --from=builder --chown=node:node /prod/api ./

USER node
EXPOSE 4567
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1:4567/health || exit 1

CMD ["node", "dist/main.js"]
