-- Aniversários de falecimento por mês e dia.
CREATE INDEX CONCURRENTLY "Person_deathday_idx" ON "Person" (substr("deathDate", 6, 5) text_pattern_ops) WHERE NOT living AND "deathDate" IS NOT NULL;
