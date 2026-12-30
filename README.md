# Família Coelho Rodrigues

Proposta de site novo para a árvore dos descendentes de Valério Coelho Rodrigues e Domiciana Vieira de Carvalho.
Foi pensado primeiro para o celular.

**Esta é uma demonstração.** Ela traz algumas pessoas históricas, com as fontes, e uma família inventada.
Toda pessoa inventada aparece com o aviso “Pessoa fictícia”. O site oficial é o da
[ADVC](https://www.coelhorodrigues.ong.br/).

## Instalar

Você só precisa do [Docker](https://docs.docker.com/get-started/get-docker/).

```bash
docker compose up -d --build --wait
```

Abra <http://localhost:8080>. O contêiner leva tudo: o site, a API e o banco.

| Para | Rode |
| --- | --- |
| Usar outra porta | `PORTA=9000 docker compose up -d` |
| Parar | `docker compose stop` |
| Atualizar | `git pull && docker compose up -d --build --wait` |
| Ver o que houve | `docker compose logs --tail 50` |
| Guardar uma cópia do banco | `docker compose exec -T site pg_dump -h /tmp coelho_rodrigues > copia.sql` |
| Guardar os arquivos enviados | `docker compose cp site:/data/arquivos ./copia-arquivos` |
| Ver a chave dos voluntários | `docker compose exec site cat /data/chave-voluntarios` |

- Os dados ficam no volume `dados` e sobrevivem a atualizações. `docker compose down -v` apaga tudo.
- A cópia de segurança contém nome, e-mail e telefone de quem enviou formulários. Guarde-a em lugar protegido.
- A chave abre o painel, em `/admin`. Ele mostra contatos de quem enviou formulários. Trate a chave como senha.
- O site atende só no próprio computador. Para publicar, ponha na frente um proxy com HTTPS e use `TRUST_PROXY=1`.

### Receber aviso de envio novo

Instale o aplicativo [ntfy](https://ntfy.sh) no celular dos voluntários e assine um canal com nome difícil de adivinhar. Depois:

```bash
NOTIFY_URL=https://ntfy.sh/nome-dificil docker compose up -d
```

O aviso diz só quantos envios esperam. Quem souber o nome do canal consegue ler os avisos.

### Trazer o texto do livro

O texto completo do livro é da ADVC e não vem no repositório. Use só com a permissão dela. Rode com o site no ar (precisa do Node 24):

```bash
docker compose exec -T site cat /data/chave-voluntarios | node scripts/importar-livro.mjs http://127.0.0.1:8080
```

Depois disso, o texto é editado no painel. Rodar de novo troca o texto pelo do site da ADVC e mantém os resumos.

### Trazer os aniversários

Com a autorização da ADVC, este comando traz os próximos 7 dias. Ele deixa de fora quem não tem falecimento registrado:

```bash
node scripts/importar-aniversarios.mjs --dias=7 | docker compose exec -T site psql -q -h /tmp coelho_rodrigues
```

O site da ADVC recebe um pedido por segundo. O ano inteiro (`--dias=366`) leva perto de meia hora.

## O que já funciona

- Busca por nome sem acento, lugar, profissão e código do FamilySearch.
- Página da pessoa com fontes, grau de confiança e aviso quando as fontes discordam.
- “Como somos parentes?”, com o caminho entre duas pessoas.
- Árvore desenhada, para baixo (filhos e netos) e para cima (pais e avós), com zoom. Também abre como lista.
- A história de Valério em capítulos, na capa e em página própria.
- Doações com botão de copiar, doadores, notícias, links e patrocínio.
- Arquivos para baixar.
- Livro da genealogia: índice na capa, resumo de cada capítulo, busca no texto e “continuar de onde parou”.
- Aniversários por dia, impressão e todos os endereços do site antigo.
- Painel dos voluntários: fila por tempo de espera, comparação com o acervo, possíveis repetidos, histórico, arquivos e textos.
- Importação das fichas do site antigo da ADVC, com o mesmo número de cada pessoa (`scripts/coletar-acervo.mjs` e `scripts/importar-acervo.mjs`).
- Mapa da família e da linha de cada pessoa, com os caminhos de Portugal ao Piauí. Busca de locais a cada letra.
- Calendário de aniversários para assinar no celular.
- Auditoria do acervo e planilha dos envios no painel.
- Fale conosco e ajuda.
- Registros antigos com busca no texto original e fotos dos livros mais nítidas.
- Formulários para incluir família, corrigir e se associar. Eles conferem datas e guardam rascunho.
- Arquivo GEDCOM sem nenhuma pessoa viva.
- Links do site antigo levam à página certa.

## O que ainda falta

- Conta própria para cada voluntário. Hoje há uma chave só.
- Aplicar na árvore, pelo painel, uma correção aprovada.
- Importação do acervo da ADVC.
- Publicação em um endereço próprio.

## Desenvolver

Veja [AGENTS.md](AGENTS.md).
