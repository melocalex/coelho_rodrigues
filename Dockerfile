# Compilação: esta parte não vai para a imagem final.
FROM node:24-alpine AS build
WORKDIR /app
RUN corepack enable
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile
COPY . .
RUN pnpm prisma:generate && pnpm build && pnpm build:bundle

# Imagem final: Alpine, Node, Postgres e o site.
FROM alpine:3.23
RUN apk add --no-cache nodejs postgresql16 postgresql16-contrib \
  && mkdir -p /app /data && chown postgres:postgres /data
WORKDIR /app
COPY --from=build /app/dist/bundle dist/bundle
COPY --from=build /app/dist/web dist/web
COPY prisma/migrations prisma/migrations
COPY docker/entrypoint.sh /usr/local/bin/entrypoint
# O pacote avisa ao Node que os arquivos .js são módulos ES.
RUN echo '{"type":"module"}' > package.json
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3000
USER postgres
VOLUME /data
EXPOSE 3000
STOPSIGNAL SIGTERM
HEALTHCHECK --interval=30s --timeout=5s --start-period=60s --start-interval=2s \
  CMD wget -q -O /dev/null http://127.0.0.1:3000/v1/people/1 || exit 1
ENTRYPOINT ["entrypoint"]
