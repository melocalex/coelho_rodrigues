#!/usr/bin/env bash
# Postgres local só deste projeto, em .data/pg. Não toca no Postgres do sistema.
set -euo pipefail
# Sem locale válido, o Postgres do Homebrew não sobe no macOS.
export LC_ALL=en_US.UTF-8
cd "$(dirname "$0")/.."
DATA=.data/pg PORT=55432
case "${1:-}" in
  start)
    [ -d "$DATA" ] || { mkdir -p .data; initdb -D "$DATA" -U app -A trust -E UTF8 --locale=C >/dev/null; }
    pg_ctl -D "$DATA" status >/dev/null 2>&1 || pg_ctl -D "$DATA" -w -l .data/pg.log \
      -o "-p $PORT -c listen_addresses=127.0.0.1 -c unix_socket_directories=''" start
    psql -h 127.0.0.1 -p $PORT -U app postgres -tAc "select 1 from pg_database where datname='coelho_rodrigues'" | grep -q 1 \
      || createdb -h 127.0.0.1 -p $PORT -U app coelho_rodrigues ;;
  stop) pg_ctl -D "$DATA" -m fast stop ;;
  *) echo "uso: db.sh start|stop"; exit 1 ;;
esac
