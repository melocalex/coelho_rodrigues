-- Campos que a ficha do site da ADVC tem e o acervo ainda não guardava.
ALTER TABLE "Person"
  ADD COLUMN "birthName" TEXT,
  ADD COLUMN "baptism" TEXT,
  ADD COLUMN "baptismPlace" TEXT,
  ADD COLUMN "burial" TEXT,
  ADD COLUMN "burialPlace" TEXT,
  ADD COLUMN "photo" TEXT;
ALTER TABLE "Union" ADD COLUMN "ending" TEXT;
