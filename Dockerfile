FROM node:22-bookworm-slim

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY tsconfig.json ./
COPY src ./src
COPY scripts ./scripts
COPY docs ./docs

RUN npm run build

ENV DOCS_DIR=/app/docs
ENV DATA_DIR=/app/data
ENV NODE_ENV=production

EXPOSE 4012

CMD ["sh", "-c", "node build/scripts/ingest.js && node build/src/index.js"]