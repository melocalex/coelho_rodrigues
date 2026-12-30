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

## O que já funciona

- Busca por nome sem acento, lugar, profissão e código do FamilySearch.
- Página da pessoa com fontes, grau de confiança e aviso quando as fontes discordam.
- “Como somos parentes?”, com o caminho entre duas pessoas.
- Árvore desenhada, para baixo (filhos e netos) e para cima (pais e avós), com zoom. Também abre como lista.
- A história de Valério em capítulos, na capa e em página própria.
- Doações com botão de copiar, doadores, notícias, links e patrocínio.
- Arquivos para baixar.
- Painel dos voluntários: envios dos formulários, arquivos e textos do site.
- Busca de locais a cada letra e mapa na página da pessoa.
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
