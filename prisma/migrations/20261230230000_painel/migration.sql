-- Painel: andamento dos envios e textos do site editados pelos voluntários.
CREATE TYPE "SubmissionStatus" AS ENUM ('novo', 'andamento', 'resolvido');

ALTER TABLE "Submission"
  ADD COLUMN "status" "SubmissionStatus" NOT NULL DEFAULT 'novo',
  ADD COLUMN "note" TEXT NOT NULL DEFAULT '';

CREATE INDEX "Submission_status_createdAt_id_idx" ON "Submission" ("status", "createdAt" DESC, "id");

CREATE TABLE "SiteText" (
  "section" TEXT NOT NULL,
  "content" JSONB NOT NULL,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "SiteText_pkey" PRIMARY KEY ("section")
);
