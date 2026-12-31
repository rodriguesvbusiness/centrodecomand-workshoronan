FROM oven/bun:1.4.5 AS build
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile
COPY src ./src
COPY web ./web
COPY vite.config.ts tsconfig.json theme.css ./
RUN bun run build
FROM oven/bun:1.4.5
WORKDIR /app
ENV NODE_ENV=production
COPY package.json bun.lock ./
RUN bun install --production --frozen-lockfile
COPY --from=build /app/dist ./dist
COPY src ./src
COPY index.ts login.html theme.css ./
USER bun
EXPOSE 3000
CMD ["bun", "run", "start"]
