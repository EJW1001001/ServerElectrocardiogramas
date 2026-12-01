FROM node:20-slim

WORKDIR /usr/src/app

# Build tools for better-sqlite3 when no prebuilt binary is available
RUN apt-get update && apt-get install -y --no-install-recommends \
    python3 \
    make \
    g++ \
    && rm -rf /var/lib/apt/lists/*

COPY package*.json ./
# Dev dependencies are needed to build the Vue client
RUN npm ci

COPY . .

# Build the client (Vite -> dist/) and drop dev dependencies afterwards
RUN npm run build && npm prune --omit=dev

ENV NODE_ENV=production
EXPOSE 4000 2121 30000-30100

CMD [ "node", "server.js" ]
