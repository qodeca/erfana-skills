FROM node:22.11.0-alpine3.20@sha256:1563affc66fa9a137dc3b20c6d937c34ae8f99d1a2c59ab94dc6253fcbb4e564 AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY src ./src

FROM node:22.11.0-alpine3.20@sha256:1563affc66fa9a137dc3b20c6d937c34ae8f99d1a2c59ab94dc6253fcbb4e564
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build --chown=node:node /app /app
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=3s --retries=3 CMD wget -qO- http://127.0.0.1:3000/healthz || exit 1
CMD ["node", "src/server.js"]
