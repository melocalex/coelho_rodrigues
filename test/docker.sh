#!/usr/bin/env bash
# Testa o contêiner com um projeto e um volume só do teste. Não toca nos dados de quem usa o site.
set -euo pipefail
cd "$(dirname "$0")/.."
export PORTA=8099
site=coelho-teste-site-1
bad=$(mktemp -d)
c() { docker compose -p coelho-teste "$@" >/dev/null 2>&1; }
q() { docker exec "$site" psql -h /tmp -d coelho_rodrigues -tAc "$1"; }
check() { [ "$2" = "$3" ] && echo "ok     $1" || { echo "FALHOU $1: esperava '$3', veio '$2'"; exit 1; }; }
trap 'c down -v; rm -r "$bad"' EXIT
back() { # espera o contêiner reiniciar sozinho
  for _ in $(seq 40); do
    [ "$(docker inspect -f '{{.RestartCount}}' "$site")" -ge "$1" ] && curl -sf -o /dev/null "http://127.0.0.1:$PORTA/v1/people/1" && return
    sleep 0.5
  done
  echo "FALHOU: o site não voltou"; docker logs --tail 20 "$site"; exit 1
}

c build
c down -v
c up -d --wait
check 'roda sem ser root' "$(docker exec "$site" id -un)" postgres
curl -sf -o /dev/null "http://127.0.0.1:$PORTA/v1/submissions" -H 'content-type: application/json' \
  -d '{"kind":"associacao","city":"Oeiras","state":"PI","relatedPersonId":null,"contact":{"name":"Quem Testa","email":"teste@example.com","phone":""},"consent":true}'
check 'contato fora do log' "$(docker logs "$site" 2>&1 | grep -c teste@example.com || true)" 0

# Uma importação antiga trouxe alguém com falecimento lançado por engano. A nova precisa tirar.
q "insert into \"OldSiteAnniversary\" values (990002, 'Viva Sigilosa', '', '2015-12-31', null), (990004, 'Outra Sigilosa', '', '1990-06-01', '2020-12-31')" >/dev/null
node scripts/importar-aniversarios.mjs --de=12-31 --fonte=test/e2e/aniversarios-antigo.html 2>/dev/null | docker exec -i "$site" psql -q -h /tmp coelho_rodrigues
born="$(curl -sf "http://127.0.0.1:$PORTA/v1/anniversaries?month=12&day=31")"
check 'aniversário do site antigo aparece' "$(grep -c '"id":990001,"kind":"nascimento","name":"Falecida' <<<"$born")" 1
check 'quem pode estar vivo não aparece' "$(grep -c Sigilosa <<<"$born" || true)" 0

old="$(mktemp -d)"
mkdir -p "$old/paginas/800"
iconv -f utf-8 -t cp1252 test/e2e/ficha-antiga.html | gzip > "$old/paginas/800/800001.html.gz"
iconv -f utf-8 -t cp1252 test/e2e/filha-antiga.html | gzip > "$old/paginas/800/800003.html.gz"
node scripts/importar-acervo.mjs --pasta="$old" 2>/dev/null | docker exec -i "$site" psql -q -h /tmp coelho_rodrigues
rm -r "$old"
check 'ficha do site antigo entra com os vínculos' "$(curl -sf "http://127.0.0.1:$PORTA/v1/people/800001" | grep -c '"id":800003')" 1
check 'filha viva entra sem data' "$(curl -sf "http://127.0.0.1:$PORTA/v1/people/800003" | grep -c 1950 || true)" 0

docker exec "$site" sh -c 'kill -9 $(ps -o pid,args | grep "[n]ode dist" | awk "{print \$1}")'
back 1
check 'site morto: volta com os dados' "$(q 'select count(*) from "Submission"')" 1
docker exec "$site" sh -c 'kill -9 $(head -1 /data/pg/postmaster.pid)'
back 2
check 'banco morto: volta com os dados' "$(q 'select count(*) from "Submission"')" 1

c stop
check 'para em ordem' "$(docker inspect -f '{{.State.ExitCode}}' "$site")" 0
c down
echo 'create table sobra (i int); select nao_existe;' > "$bad/migration.sql"
code=0
docker run --rm -v coelho-teste_dados:/data -v "$bad:/app/prisma/migrations/29990101000000_ruim:ro" coelho-rodrigues >/dev/null 2>&1 || code=$?
check 'atualização ruim: site não abre' "$code" 1
c up -d --wait
check 'atualização ruim: nada fica pela metade' "$(q "select to_regclass('sobra') is null")" t
check 'contêiner novo: mesmos dados' "$(q 'select count(*) from "Submission"')" 1
check 'cópia de segurança completa' "$(docker exec "$site" pg_dump -h /tmp coelho_rodrigues | grep -c 'dump complete')" 1
