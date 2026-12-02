FROM node:24.11.1-alpine AS build

RUN corepack enable && corepack prepare pnpm@10.23.0 --activate
WORKDIR /app

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json ./
COPY apps/api/package.json apps/api/package.json
COPY apps/web/package.json apps/web/package.json
COPY apps/analyzer-worker/package.json apps/analyzer-worker/package.json
COPY packages/contracts/package.json packages/contracts/package.json
COPY packages/analyzers/package.json packages/analyzers/package.json
COPY packages/patch-engine/package.json packages/patch-engine/package.json
COPY packages/ai/package.json packages/ai/package.json
RUN pnpm install --frozen-lockfile

COPY apps ./apps
COPY packages ./packages
RUN pnpm build

FROM node:24.11.1-alpine AS api
ENV NODE_ENV=production
WORKDIR /app
COPY --chown=node:node --from=build /app/package.json /app/pnpm-workspace.yaml ./
COPY --chown=node:node --from=build /app/node_modules ./node_modules
COPY --chown=node:node --from=build /app/apps/api ./apps/api
COPY --chown=node:node --from=build /app/packages/contracts ./packages/contracts
USER node
EXPOSE 3000
CMD ["node", "apps/api/dist/main.js"]

FROM nginx:1.29.4-alpine AS web
COPY infra/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/apps/web/dist /usr/share/nginx/html
EXPOSE 80

FROM node:24.11.1-alpine AS analyzer-worker
ENV NODE_ENV=production
WORKDIR /app
COPY --chown=node:node --from=build /app/apps/analyzer-worker ./apps/analyzer-worker
USER node
CMD ["node", "apps/analyzer-worker/dist/main.js"]
