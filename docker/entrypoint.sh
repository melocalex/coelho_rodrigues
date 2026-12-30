#!/bin/sh
# Sobe o banco e o site no mesmo contêiner. Se um dos dois parar, o contêiner para.
set -eu

DB=coelho_rodrigues
export PGHOST=/tmp PGUSER=postgres PGDATA=/data/pg
export DATABASE_URL="postgresql://postgres@localhost/$DB?host=/tmp"

if [ ! -s "$PGDATA/PG_VERSION" ]; then
  echo 'Primeira execução: criando o banco.'
  # O banco só atende por um arquivo interno (/tmp), sem porta de rede. Por isso não há senha.
  initdb -A trust -E UTF8 --locale=C >/dev/null
fi

# Chave da área dos voluntários, sorteada uma vez. Ela não vai para o log.
export ACCESS_KEY_FILE=/data/chave-voluntarios FILES_DIR=/data/arquivos
if [ ! -s "$ACCESS_KEY_FILE" ]; then
  (umask 077; head -c 18 /dev/urandom | base64 | tr '+/' '-_' > "$ACCESS_KEY_FILE")
fi

postgres -c listen_addresses= -c unix_socket_directories=/tmp -c shared_buffers=32MB -c log_min_messages=warning &
db=$!
site=
stop() {
  trap - TERM INT
  [ -z "$site" ] || { kill -TERM "$site" 2>/dev/null || true; wait "$site" || true; }
  kill -INT "$db" 2>/dev/null || true
  wait "$db" || true
}
trap 'stop; exit 0' TERM INT

tries=0
until pg_isready -q; do
  kill -0 "$db" 2>/dev/null || { echo 'O banco não subiu. Veja o erro acima.' >&2; exit 1; }
  tries=$((tries + 1))
  [ "$tries" -lt 120 ] || { echo 'O banco demorou mais de 60 segundos.' >&2; stop; exit 1; }
  sleep 0.5
done

prepare() {
  psql -tAc "select 1 from pg_database where datname='$DB'" | grep -q 1 || createdb "$DB" || return 1
  q() { psql -q -v ON_ERROR_STOP=1 -d "$DB" "$@"; }
  # Mesma ordem do Prisma: uma pasta por migration, cada uma aplicada uma vez.
  q -c 'set client_min_messages = warning; create table if not exists _container_migrations (name text primary key, applied_at timestamptz not null default now())' || return 1
  for file in prisma/migrations/*/migration.sql; do
    name=$(basename "$(dirname "$file")")
    [ -z "$(q -tAc "select 1 from _container_migrations where name='$name'")" ] || continue
    echo "Atualizando o banco: $name"
    # Tudo ou nada: se falhar, o banco fica como estava. CONCURRENTLY não aceita transação e vem sozinho no arquivo.
    whole=-1
    ! grep -qi concurrently "$file" || whole=
    q $whole -f "$file" -c "insert into _container_migrations (name) values ('$name')" || return 1
  done
  node dist/bundle/seed.js
}
prepare || { echo 'A preparação do banco falhou. O site não foi aberto.' >&2; stop; exit 1; }

node dist/bundle/main.js &
site=$!
echo 'Site no ar, na porta 3000 do contêiner.'

# O `wait -n` do Alpine não percebe um processo morto por sinal. Por isso a conferência a cada segundo.
while kill -0 "$db" 2>/dev/null && kill -0 "$site" 2>/dev/null; do sleep 1; done
echo 'O site ou o banco parou. Encerrando.' >&2
stop
exit 1
