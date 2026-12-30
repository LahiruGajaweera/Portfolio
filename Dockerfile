# Builds the site and runs it together with the API, for hosting online.
# For development use docker-compose.yml or the two npm scripts.
FROM node:22-alpine AS site
WORKDIR /app
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

FROM node:22-alpine
WORKDIR /app/backend
ENV NODE_ENV=production
COPY backend/package*.json ./
RUN npm ci --omit=dev
COPY backend/ ./
COPY --from=site /app/dist /app/frontend/dist
EXPOSE 8000
CMD ["node", "src/index.js"]
