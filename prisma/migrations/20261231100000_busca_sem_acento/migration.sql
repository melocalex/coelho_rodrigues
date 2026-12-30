-- Profissão e notas sem acento e em minúsculas. No banco com locale C, o Postgres não sabe que “Ã” é “ã”.
ALTER TABLE "Person"
  ADD COLUMN "searchOccupation" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "searchNotes" TEXT NOT NULL DEFAULT '';
UPDATE "Person" SET
  "searchOccupation" = lower(unaccent(coalesce("occupation", ''))),
  "searchNotes" = lower(unaccent(coalesce("notes", '')))
WHERE "occupation" IS NOT NULL OR "notes" IS NOT NULL;
