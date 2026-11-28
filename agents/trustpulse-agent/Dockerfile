FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json tsconfig.json ./
RUN npm install
COPY server.ts AgentCard.json ./
RUN npm run build

FROM node:20-alpine AS runner
WORKDIR /app
COPY package*.json ./
RUN npm install --omit=dev
COPY --from=builder /app/dist ./dist
COPY AgentCard.json ./

EXPOSE 8001
ENV PORT=8001
CMD ["node", "dist/server.js"]
