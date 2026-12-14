# syntax=docker/dockerfile:1
# Stage 1: install production dependencies and run the build check
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY src ./src
COPY public ./public
COPY scripts ./scripts
RUN npm run build

# Stage 2: small runtime image that runs as the non-root node user
FROM node:22-alpine
ARG APP_VERSION=dev
LABEL org.opencontainers.image.title="name-my-pet" \
      org.opencontainers.image.version="${APP_VERSION}" \
      org.opencontainers.image.source="https://github.com/samuelshine/devops-ete-q3"
ENV NODE_ENV=production PORT=3000 APP_VERSION=${APP_VERSION}
WORKDIR /app
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./
USER node
EXPOSE 3000
HEALTHCHECK --interval=15s --timeout=3s --start-period=5s CMD wget -qO- http://localhost:3000/healthz || exit 1
CMD ["node", "src/server.js"]
