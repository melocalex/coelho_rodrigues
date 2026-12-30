# Família Coelho Rodrigues — guia único do repositório

Site de genealogia dos descendentes de Valério Coelho Rodrigues, mantido para a ADVC.
Monólito em TypeScript: NestJS/Fastify, Prisma/Postgres, React/Vite e zod. Um repositório, um
`package.json`, um processo em produção. Versões: `package.json`.

Este arquivo é a fonte única de arquitetura, convenções e revisão, para pessoas e agentes.

## Como o agente trabalha aqui

1. **Pense antes.** Declare suposições. Se houver dúvida que muda o resultado, pergunte.
2. **Simplifique.** Faça o mínimo necessário. Sem abstração de uso único nem opção que ninguém pediu.
3. **Seja cirúrgico.** Toda linha alterada serve à tarefa. Reporte código morto antigo; não o apague.
4. **Verifique.** Transforme a tarefa em critério testável e itere até passar.
5. **Não destrua trabalho.** Nada de `git reset --hard`, `git clean -f` ou `push --force` sem pedido.
6. **Não afirme o que não conferiu.** Se uma ferramenta falhou, diga e rode de novo.
7. **Pare o laço.** Se a mesma tentativa falhar duas vezes, pare e relate.
8. **Edite com a ferramenta de edição**, não com `sed -i` ou redirecionamento. Exceção: mudança mecânica em
   muitos arquivos.

## Escrita

Vale para documentação, commit, pull request e texto da tela.

- Português do Brasil. Preserve acentos, aspas curvas e travessões.
- Frases de até 20 palavras, com uma ideia cada. Voz ativa. Palavras simples.
- Use o mesmo termo para a mesma coisa, sempre.
- Transcrição histórica é citação: nunca corrija a grafia.
- Não copie em prosa um número que o código já guarda.

## Arquitetura

```text
src/shared/    contratos zod e regras puras usadas pelos dois lados
src/server/    API NestJS; em produção também entrega o app web
  people/  kinship/  records/  places/  audit/  library/  texts/  submissions/  access/  export/  common/  seed/
src/web/       app React
  app/         casca, rotas, cliente da API
  features/    uma pasta por assunto da tela
  ui/          peças usadas por mais de uma feature
prisma/        schema e migrations
test/e2e/      Playwright contra o monólito compilado
docker/        partida do contêiner; o Dockerfile e o compose.yaml ficam na raiz
```

1. A tela chama `/v1/...` por `src/web/app/api.ts`, que valida a resposta com o contrato zod.
2. Controller valida a entrada com o **mesmo** contrato, chama o service, e o service lê o Prisma.
3. O servidor devolve erro como `{ error: { code, message } }`. A tela decide pelo `code`.

Regras:

- **Agrupe por feature, não por camada.** Proibidas pastas `controllers/`, `services/` ou `dto/`.
- **`src/shared` não importa de `server` nem de `web`.** `web` nunca importa de `server`.
- **Um contrato só.** Mudou um formato? Mude em `src/shared/contracts.ts`. O typecheck mostra os dois lados.
- `shared/` e `ui/` recebem só o que nenhuma feature possui.

## Invariantes do domínio

- **`Person.id` é o `numPessoa` do site antigo.** `/familia.asp?numPessoa=N` redireciona para `/pessoa/N`.
  Nunca renumere.
- **Pessoa viva é protegida no servidor.** Só o nome e os vínculos saem da API. Data, lugar, profissão e
  notas não saem, nem por busca, aniversário ou exportação. Na dúvida, `living` é `true`.
- **A exportação GEDCOM não contém nenhuma pessoa viva**, nem o nome.
- **Parente vivo também não vaza de lado.** Casamento, registro e contagem de lugar ligados a pessoa viva não saem.
- **Fonte divergente aparece.** Não escolha uma data em silêncio: grave as duas em `Evidence`.
- **Data incerta fica incerta.** “Entre 1745 e 1746” nunca vira uma data exata.
- **Pessoa fictícia tem `sample: true`** e a tela mostra isso. O banco real não tem nenhuma.
- **Envio não altera a árvore.** Formulário grava `Submission`; um voluntário confere antes.
- **Pessoas escravizadas têm nome e registro próprios.** Os registros delas são pesquisáveis como os demais.

## Textos do site

- Texto que o voluntário edita fica em `src/shared/texts.ts`: campos, limites e o texto de fábrica.
- O banco guarda só a seção editada (`SiteText`). A tela lê com `useTexts`.
- Mudou os campos de uma seção? O texto salvo que não serve mais dá lugar ao de fábrica. Migre-o antes.

## Mapa

- `/locais` desenha o mapa no próprio site, sem serviço de fora. `?pessoa=N` mostra só a linha de uma pessoa.
- `geocode.ts` acha o município no nome do lugar. Sem município, o lugar fica fora do mapa: não invente um ponto.
- Lugar de Portugal entra à mão em `geocode.ts`. `towns.ts` e `map-shapes.ts` são gerados: não os edite.

## Livro da genealogia

- O livro que abre o site da ADVC fica em `/livro`. O índice está na capa.
- O repositório é público e guarda só títulos e resumos nossos, em `src/shared/book.ts`. O texto completo é da ADVC.
- `scripts/importar-livro.mjs` traz o texto do site dela para o banco. Quem conduz este projeto informou, em 30/12/2026, que a ADVC pediu o site e permite a cópia.
- O script deixa de fora a lista de pessoas com resultado de DNA. Resultado de DNA é dado sensível na LGPD.
- `GET /v1/texts` não leva o livro, para não pesar na abertura de cada página.

## Acervo da ADVC

- `scripts/coletar-acervo.mjs` guarda cada ficha original em uma pasta fora do repositório. Ele para e continua de onde parou.
- Um pedido por vez: o servidor da ADVC não aguenta pedidos em paralelo.
- `scripts/importar-acervo.mjs` lê a pasta e entrega o SQL. Faltou um campo? Mude `ficha-advc.mjs` e importe de novo, sem baixar nada.
- Os dados de quem está vivo entram no banco e nunca saem da API. `isDead`, em `regras-advc.mjs`, só diz “falecido” quando não há dúvida.
- A pasta coletada e a cópia do banco têm dados pessoais. Elas nunca vão para o repositório nem para serviço de fora.

## Aniversários

- `/aniversarios` junta o acervo e a tabela `OldSiteAnniversary`. Quem está no acervo vale pelo acervo.
- `scripts/importar-aniversarios.mjs` lê os dias pedidos no site da ADVC e entrega o SQL. Os dados não entram no repositório.
- Só entra quem tem falecimento registrado. Quem não tem pode estar vivo, e o script o descarta antes de gravar.
- A tabela e o script são temporários. Dono: quem importar o acervo da ADVC, que os apaga junto. Reveja até 30/06/2027.

## Painel

- A fila de novos começa pelo mais antigo. Depois de `LATE_DAYS` dias, o envio aparece como atrasado.
- O estudo de um envio põe o acervo de hoje ao lado do que foi enviado. Ele usa a mesma proteção de pessoa viva do site.
- Toda mudança no painel grava uma linha em `Activity`, na mesma transação. A linha nunca leva nome, contato nem conteúdo.
- `/admin/auditoria` só lê. Ela mostra nome e número, nunca a data. Verificação nova entra em `PEOPLE_CHECKS`.
- A planilha leva contato. A saída fica no histórico, e texto que o Excel leria como fórmula sai neutralizado.
- `NOTIFY_URL` avisa de envio novo. O aviso leva só quantidades. O endereço vale como senha: não vai para o log nem para o painel.
- A chave é uma só. O histórico diz o que mudou e quando, nunca quem.

## Banco

1. Toda lista tem limite e pagina por cursor.
2. Nenhuma consulta dentro de laço. Leia em lote com `IN`, join ou CTE recursiva com teto de profundidade.
3. Transação nunca contém chamada de rede.
4. Índice em tabela que já tem dados usa `CREATE INDEX CONCURRENTLY`, sozinho na migration.
5. Busca por texto usa coluna `search…`, sem acento e em minúsculas, com índice `pg_trgm`. O banco tem locale `C`: `ILIKE` não casa “Ã” com “ã”.
6. Consulta nova em tabela grande leva o `EXPLAIN` no pull request.

## Tela

- **Celular primeiro.** Desenhe em 375 px; depois alargue. Nada rola para o lado sem querer.
- Alvo de toque de 44 px. Campo com letra de 16 px ou mais, senão o iOS dá zoom.
- Regras `jsx-a11y` ficam em erro. Todo campo tem rótulo; todo erro diz como corrigir.
- Campo sem dado some da tela. Não mostre “desconhecido” em série.
- Formulário longo é dividido em passos e guarda rascunho no aparelho. Foto e contato não vão para o rascunho.
- Link para fora e arquivo abrem em aba nova, com `ui/external-link.tsx`. Navegação interna fica na mesma aba.
- Ilustração feita com IA é identificada na tela. Foto de documento ajustada oferece a original.
- Ordem renderizada é comportamento. Não a mude por causa do lint.

## Segurança e privacidade

1. Segredo nunca entra no repositório, no log nem na resposta. Nada secreto em `VITE_*`.
2. Tudo que vai para o navegador é público.
3. O servidor valida toda entrada de novo. A validação da tela é só conforto.
4. Dado de contato de quem envia não vai para log e não volta por nenhuma rota pública.
5. Rota que cria sessão ou acesso é crítica. Ela exige modelo de ameaça, teste negativo e revisão humana.
6. Nada temporário sem data e dono.
7. Nunca desligue a verificação de TLS.
8. Dados bancários da ADVC ficam só em `features/association/association.ts`, iguais aos do site oficial dela.
   Não ponha nada desse quadro no painel, nem a frase: a chave é compartilhada, e quem a tivesse poderia desviar doações.
9. A única área com acesso é o painel, em `/admin` (`src/server/access`). Rota dele leva `VolunteerGuard` e teste sem sessão. A chave vem de `ACCESS_KEY` ou de um arquivo.
10. Arquivo enviado passa por tipo, assinatura e tamanho antes de ser gravado.
11. Rota pública que grava tem limite por endereço e teto por dia no site inteiro (`checkRoom`). Conta pesada e pública usa `remember`.

## Procedimento

```bash
pnpm install --frozen-lockfile
pnpm prisma:generate
pnpm db:start && pnpm db:migrate && pnpm db:seed
pnpm dev          # web em :5173, API em :3000
pnpm verify       # typecheck + oxlint, sem erro nem aviso
pnpm test:e2e     # compila e testa o monólito no navegador
pnpm test:docker  # monta a imagem e testa queda, atualização e cópia de segurança
```

- `pnpm verify` e `pnpm test:e2e` verdes antes de dizer “pronto”.
- **Prefira e2e.** Todo cenário e2e deixa uma captura em `test-results/`. Teste unitário só onde o e2e não alcança,
  e nunca escrito depois do código. Nada de teste que repete a implementação.
- Correção começa pela reprodução. Não mude um teste só para ele passar.
- Regra de lint fica em erro. Sem `any`. Supressão só na linha, com o motivo acima dela.
- Arquivo de produção tem no máximo 500 linhas; mire em 200 a 300.
- Dependência vulnerável: atualize a dependência direta. Override só com motivo e condição de remoção.

## Toolchain

- `tsc` só confere tipos. SWC compila o servidor (`es2022`, com metadados de decorator); Vite compila a web.
- Prisma fica na linha 7: `prisma`, `@prisma/client` e `@prisma/adapter-pg` na mesma versão.
- Import relativo no servidor e em `shared` termina em `.js`.

## Contêiner

- Um contêiner leva o site e o Postgres. O volume `dados` guarda o banco, os arquivos enviados e a chave dos voluntários; a imagem não guarda nada.
- O Postgres não abre porta de rede. O acesso é por `docker compose exec site psql -h /tmp coelho_rodrigues`.
- `docker/entrypoint.sh` aplica cada pasta de `prisma/migrations` uma vez, dentro de uma transação.
  Ele anota isso em `_container_migrations`. Não rode `prisma migrate deploy` no banco do contêiner.
- A imagem não leva `node_modules`: `vite.bundle.config.ts` junta o servidor e as dependências.
- Mudou o `Dockerfile`, a partida ou uma migration? Rode `pnpm test:docker`.

## Git

- Commit: `tipo(escopo): resumo em português`, com o tipo em inglês (`feat`, `fix`, `docs`…).
- Uma branch por mudança (`feat/…`, `fix/…`). Pull request antes da branch principal.
- Relate com honestidade: o que passou, o que falhou e o que não foi testado.
