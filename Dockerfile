# syntax=docker/dockerfile:1
# kad-kanvas runs the Bun production server. It uses the Nitro bun preset, per the TanStack hosting guide.
# App only; Postgres is a separate service.
# Build: docker build -t kad-kanvas .
# Run via docker-compose.yml. See the README.

FROM oven/bun:1 AS deps
WORKDIR /app
COPY package.json bun.lock* ./
RUN bun install --frozen-lockfile || bun install

FROM deps AS build
COPY . .
RUN bun run build

FROM oven/bun:1-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production \
    PORT=3100 \
    UPLOAD_DIR=/app/data/uploads

COPY --from=build /app/.output ./.output
COPY --from=build /app/src/db/migrations ./src/db/migrations
COPY --from=build /app/package.json ./package.json

RUN mkdir -p /app/data/uploads && chown -R bun:bun /app/data /app/.output /app/src
USER bun

VOLUME ["/app/data"]
EXPOSE 3100

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD bun -e "fetch('http://127.0.0.1:'+(process.env.PORT||3100)+'/api/health').then(r=>{if(!r.ok)process.exit(1)}).catch(()=>process.exit(1))"

CMD ["bun", "run", "./.output/server/index.mjs"]
