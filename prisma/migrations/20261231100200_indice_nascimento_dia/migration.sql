-- Aniversários de nascimento por mês e dia. O filtro repete a consulta: só quem já faleceu.
CREATE INDEX CONCURRENTLY "Person_birthday_idx" ON "Person" (substr("birthDate", 6, 5) text_pattern_ops) WHERE NOT living AND "birthDate" IS NOT NULL;
