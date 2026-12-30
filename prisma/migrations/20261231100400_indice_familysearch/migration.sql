-- Busca pelo código do FamilySearch.
CREATE INDEX CONCURRENTLY "Person_familySearchId_idx" ON "Person" ("familySearchId");
