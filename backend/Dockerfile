# API Shoply : Node.js 22 (SQLite intégré via node:sqlite, aucune compilation native)
FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production

COPY package*.json ./
RUN npm install --omit=dev --no-audit --no-fund

COPY src ./src

# Dossier de la base SQLite (monté sur un volume nommé par docker-compose)
RUN mkdir -p /data && chown -R node:node /data /app
USER node

ENV PORT=5000 DB_PATH=/data/shoply.db
EXPOSE 5000
HEALTHCHECK --interval=10s --timeout=3s --start-period=5s --retries=5 \
  CMD wget -qO- http://127.0.0.1:5000/api/health >/dev/null || exit 1

CMD ["node", "--no-warnings", "src/server.js"]
