FROM node:22-alpine

WORKDIR /app

# Copy server package files and install dependencies
COPY server/package.json server/package-lock.json* ./
RUN npm ci --omit=dev

# Copy server source code
COPY server/src ./src
COPY server/scripts ./scripts
COPY server/data ./data

EXPOSE 10000

CMD ["node", "src/index.js"]
