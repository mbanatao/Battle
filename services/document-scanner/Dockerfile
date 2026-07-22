FROM node:22-bookworm-slim AS dependencies
WORKDIR /app
RUN corepack enable
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile --ignore-scripts

FROM dependencies AS build
COPY services/document-scanner ./services/document-scanner
RUN pnpm exec tsc -p services/document-scanner/tsconfig.json

FROM node:22-bookworm-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production
RUN corepack enable
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --prod --frozen-lockfile --ignore-scripts \
  && pnpm store prune \
  && rm -rf /root/.cache
COPY --from=build /app/services/document-scanner/dist ./services/document-scanner/dist
USER node
EXPOSE 8080
CMD ["node", "services/document-scanner/dist/worker.js"]
