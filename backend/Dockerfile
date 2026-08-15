# Imagen del servicio propio "pagare-service" (Producto 1: DOCKER_IMAGE_TAG=pagare-service:v1.0.0)
FROM node:20-slim

# El cliente psql se usa como capa de acceso a PostgreSQL (ver src/config/db.js).
RUN apt-get update \
    && apt-get install -y --no-install-recommends postgresql-client \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package.json ./
RUN npm install --omit=dev

COPY . .

RUN mkdir -p storage/pagares

EXPOSE 3000
CMD ["node", "server.js"]
