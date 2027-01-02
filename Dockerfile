# Structure attendue à la racine : ocb-front/ et server/

# --- Build du front (indépendant de l'architecture cible) ---
FROM --platform=$BUILDPLATFORM node:24-alpine AS frontend-build
WORKDIR /app
COPY ocb-front/package*.json ./
RUN npm ci
COPY ocb-front/ ./
ENV VITE_API_URL=/api
RUN npm run build

# --- Build du backend ---
FROM node:24-alpine AS backend-build
WORKDIR /app
COPY server/package*.json ./
RUN npm ci
COPY server/ ./
RUN npm run build

# --- Dépendances de production du backend ---
FROM node:24-alpine AS backend-deps
WORKDIR /app
COPY server/package*.json ./
COPY server/drizzle ./drizzle
RUN npm ci --omit=dev

# --- Image finale ---
FROM node:24-alpine
RUN apk add --no-cache nginx su-exec tini
RUN mkdir -p /app/data/photo /app/data/traineddata && chown -R node:node /app/data
ENV NODE_ENV=production PORT=8098
WORKDIR /app

COPY --from=backend-deps  /app/node_modules ./node_modules
COPY --from=backend-build /app/dist ./dist
COPY --from=backend-build /app/package.json ./
COPY --from=backend-deps /app/drizzle ./drizzle
COPY --from=frontend-build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/nginx.conf
COPY --chmod=755 start.sh /usr/local/bin/start.sh

EXPOSE 8098 8099
ENTRYPOINT ["/sbin/tini", "--"]
CMD ["start.sh"]