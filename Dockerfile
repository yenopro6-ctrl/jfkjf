# NOX ACADEMY — image de production
# Node 22 LTS : compatible avec le module natif better-sqlite3 utilisé par la base.

FROM node:22-alpine AS build
RUN apk upgrade --no-cache && apk add --no-cache python3 make g++
WORKDIR /app
COPY package*.json ./
# better-sqlite3 se compile ici si aucun binaire préconstruit n'est disponible pour musl.
RUN npm install
COPY . .
RUN npm run build && npm prune --omit=dev

FROM node:22-alpine
# La date clé le cache : AppJet la maintient à jour pour installer les correctifs OS du jour.
RUN echo "os-refresh 2026-12-09" && apk upgrade --no-cache
WORKDIR /app
COPY --from=build /app ./
ENV NODE_ENV=production
ENV PORT=3000
EXPOSE 3000
# Base de données SQLite dans /app/data, accessible à l'utilisateur non-root.
RUN mkdir -p /app/data /home/appjet && chown -R 10001:10001 /app /home/appjet
ENV HOME=/home/appjet
ENV DATA_DIR=/app/data
USER 10001:10001
CMD ["npm", "start"]
