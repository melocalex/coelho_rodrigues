-- Nome parecido, para avisar sobre cadastro repetido.
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- Tabela ainda vazia: o índice comum não bloqueia ninguém.
CREATE INDEX "Person_searchName_trgm_idx" ON "Person" USING gin ("searchName" gin_trgm_ops);
