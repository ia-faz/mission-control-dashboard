FROM node:22-alpine

WORKDIR /app

# Copy package files first for layer caching
COPY package.json ./
RUN npm install --omit=dev

# Copy source
COPY src ./src

EXPOSE 3001

CMD ["node", "src/index.js"]
