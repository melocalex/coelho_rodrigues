-- Aniversários trazidos do site da ADVC por `scripts/importar-aniversarios.mjs`. Só entra quem tem falecimento registrado.
CREATE TABLE "OldSiteAnniversary" (
  "id" INTEGER NOT NULL,
  "name" TEXT NOT NULL,
  "lifespan" TEXT NOT NULL,
  "birthDate" TEXT,
  "deathDate" TEXT,
  CONSTRAINT "OldSiteAnniversary_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "OldSiteAnniversary_birthday_idx" ON "OldSiteAnniversary" (substr("birthDate", 6, 5) text_pattern_ops);
CREATE INDEX "OldSiteAnniversary_deathday_idx" ON "OldSiteAnniversary" (substr("deathDate", 6, 5) text_pattern_ops);
