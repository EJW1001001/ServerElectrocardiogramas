FROM node:20-slim

# Create app directory
WORKDIR /usr/src/app

# Install build dependencies for sqlite3/better-sqlite3 if needed
RUN apt-get update && apt-get install -y \
    python3 \
    make \
    g++ \
    && rm -rf /var/lib/apt/lists/*

# Copy package files
COPY package*.json ./

# Install dependencies (both dev and prod, because we need to build the Vite client)
RUN npm install

# Bundle app source
COPY . .

# Build the client assets (Vite builds into public folder)
RUN npm run build

# Expose ports
EXPOSE 4000
EXPOSE 2121
EXPOSE 30000-30100

# Start server
CMD [ "node", "server.js" ]
