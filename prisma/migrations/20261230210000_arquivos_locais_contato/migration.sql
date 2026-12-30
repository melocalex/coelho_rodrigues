-- Fale conosco usa a mesma caixa de envios.
ALTER TYPE "SubmissionKind" ADD VALUE 'contato';

-- Lugares sem acento, para a busca. O preenchimento repete a regra de `normalize` em src/shared/text.ts.
CREATE EXTENSION IF NOT EXISTS unaccent;
ALTER TABLE "Person" ADD COLUMN "searchPlace" TEXT NOT NULL DEFAULT '';
UPDATE "Person" SET "searchPlace" =
  trim(regexp_replace(lower(unaccent(concat_ws(' | ', "birthPlace", "deathPlace"))), '\s+', ' ', 'g'));

-- O site ainda não tem acervo real no ar: o índice comum não bloqueia ninguém.
CREATE INDEX "Person_searchPlace_trgm_idx" ON "Person" USING gin ("searchPlace" gin_trgm_ops);

CREATE TABLE "LibraryFile" (
    "id" SERIAL NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "url" TEXT,
    "storedAs" TEXT,
    "published" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "LibraryFile_pkey" PRIMARY KEY ("id")
);
