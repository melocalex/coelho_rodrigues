-- O que mudou no painel e quando. Não guarda nome, contato nem conteúdo: apagar um envio apaga os dados de verdade.
CREATE TABLE "Activity" (
  "id" SERIAL NOT NULL,
  "action" TEXT NOT NULL,
  "subject" TEXT NOT NULL,
  "submissionId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Activity_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "Activity_submissionId_idx" ON "Activity" ("submissionId");
