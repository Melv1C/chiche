# syntax=docker/dockerfile:1
# Production image, built by Dokploy for staging and production.
# Vite+ installs and builds; Node's own image runs. Keep its tag at package.json's devEngines.runtime.

FROM ghcr.io/voidzero-dev/vite-plus:1.8.0 AS vp
COPY --chown=vp:vp package.json bun.lock ./

FROM vp AS build
# No lifecycle scripts: `prepare` installs git hooks
RUN vp install --frozen-lockfile --ignore-scripts
COPY --chown=vp:vp . .
RUN vp build

# Runtime dependencies only, for scripts/migrate.ts; the server bundle in .output is self-contained
FROM vp AS deps
RUN vp install --frozen-lockfile --ignore-scripts --prod

FROM node:26.13.1-slim
WORKDIR /app
ENV NODE_ENV=production PORT=3000
COPY --from=deps /app/node_modules ./node_modules
COPY --from=build /app/.output ./.output
COPY package.json ./
COPY scripts/migrate.ts ./scripts/
COPY drizzle ./drizzle
USER node
EXPOSE 3000
CMD ["sh", "-c", "node scripts/migrate.ts && exec node .output/server/index.mjs"]
