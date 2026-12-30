-- Busca por profissão e por notas.
CREATE INDEX CONCURRENTLY "Person_searchOccupation_searchNotes_trgm_idx" ON "Person" USING gin ("searchOccupation" gin_trgm_ops, "searchNotes" gin_trgm_ops);
