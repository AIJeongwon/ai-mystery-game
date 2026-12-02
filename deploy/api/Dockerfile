FROM node:24-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev && mkdir usage && chown node:node usage
COPY server/ server/
USER node
CMD ["node", "server/index.js"]
