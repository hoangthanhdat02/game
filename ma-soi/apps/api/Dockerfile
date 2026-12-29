FROM node:22.14-alpine AS base
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
RUN corepack enable

FROM base AS builder
WORKDIR /app
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml tsconfig.base.json ./
COPY packages/shared/package.json ./packages/shared/package.json
COPY apps/api/package.json ./apps/api/package.json
RUN --mount=type=cache,id=pnpm-masoi-api,target=/pnpm/store pnpm install --frozen-lockfile --filter @ma-soi/shared --filter @ma-soi/api
COPY packages/shared ./packages/shared
COPY apps/api ./apps/api
RUN pnpm --filter @ma-soi/shared build && pnpm --filter @ma-soi/api build
RUN pnpm --filter @ma-soi/api --prod deploy /prod/api

FROM node:22.14-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=4667
COPY --from=builder --chown=node:node /prod/api ./
USER node
EXPOSE 4667
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1:4667/health || exit 1
CMD ["node", "dist/main.js"]
