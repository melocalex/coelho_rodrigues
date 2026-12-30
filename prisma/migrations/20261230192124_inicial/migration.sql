-- CreateEnum
CREATE TYPE "Sex" AS ENUM ('M', 'F');

-- CreateEnum
CREATE TYPE "Confidence" AS ENUM ('CONFIRMADO', 'PROVAVEL', 'INCERTO');

-- CreateEnum
CREATE TYPE "SubmissionKind" AS ENUM ('familia', 'correcao', 'associacao');

-- CreateTable
CREATE TABLE "Person" (
    "id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "nickname" TEXT,
    "searchName" TEXT NOT NULL,
    "sex" "Sex" NOT NULL,
    "living" BOOLEAN NOT NULL DEFAULT true,
    "sample" BOOLEAN NOT NULL DEFAULT false,
    "birthDate" TEXT,
    "birthYear" INTEGER,
    "birthLabel" TEXT,
    "birthPlace" TEXT,
    "deathDate" TEXT,
    "deathYear" INTEGER,
    "deathLabel" TEXT,
    "deathPlace" TEXT,
    "occupation" TEXT,
    "notes" TEXT,
    "familySearchId" TEXT,
    "fatherId" INTEGER,
    "motherId" INTEGER,
    "birthOrder" INTEGER,

    CONSTRAINT "Person_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Union" (
    "aId" INTEGER NOT NULL,
    "bId" INTEGER NOT NULL,
    "label" TEXT,
    "place" TEXT,

    CONSTRAINT "Union_pkey" PRIMARY KEY ("aId","bId")
);

-- CreateTable
CREATE TABLE "Evidence" (
    "id" SERIAL NOT NULL,
    "personId" INTEGER NOT NULL,
    "field" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "confidence" "Confidence" NOT NULL,
    "note" TEXT,

    CONSTRAINT "Evidence_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Record" (
    "id" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "year" INTEGER NOT NULL,
    "place" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "transcription" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "searchText" TEXT NOT NULL,

    CONSTRAINT "Record_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RecordPerson" (
    "recordId" INTEGER NOT NULL,
    "personId" INTEGER NOT NULL,
    "role" TEXT NOT NULL,

    CONSTRAINT "RecordPerson_pkey" PRIMARY KEY ("recordId","personId")
);

-- CreateTable
CREATE TABLE "Submission" (
    "id" TEXT NOT NULL,
    "protocol" TEXT NOT NULL,
    "kind" "SubmissionKind" NOT NULL,
    "personId" INTEGER,
    "payload" JSONB NOT NULL,
    "warnings" TEXT[],
    "photo" BYTEA,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Submission_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Person_fatherId_idx" ON "Person"("fatherId");

-- CreateIndex
CREATE INDEX "Person_motherId_idx" ON "Person"("motherId");

-- CreateIndex
CREATE INDEX "Person_searchName_id_idx" ON "Person"("searchName", "id");

-- CreateIndex
CREATE INDEX "Union_bId_idx" ON "Union"("bId");

-- CreateIndex
CREATE INDEX "Evidence_personId_idx" ON "Evidence"("personId");

-- CreateIndex
CREATE INDEX "RecordPerson_personId_idx" ON "RecordPerson"("personId");

-- CreateIndex
CREATE UNIQUE INDEX "Submission_protocol_key" ON "Submission"("protocol");

-- AddForeignKey
ALTER TABLE "Person" ADD CONSTRAINT "Person_fatherId_fkey" FOREIGN KEY ("fatherId") REFERENCES "Person"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Person" ADD CONSTRAINT "Person_motherId_fkey" FOREIGN KEY ("motherId") REFERENCES "Person"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Union" ADD CONSTRAINT "Union_aId_fkey" FOREIGN KEY ("aId") REFERENCES "Person"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Union" ADD CONSTRAINT "Union_bId_fkey" FOREIGN KEY ("bId") REFERENCES "Person"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Evidence" ADD CONSTRAINT "Evidence_personId_fkey" FOREIGN KEY ("personId") REFERENCES "Person"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RecordPerson" ADD CONSTRAINT "RecordPerson_recordId_fkey" FOREIGN KEY ("recordId") REFERENCES "Record"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RecordPerson" ADD CONSTRAINT "RecordPerson_personId_fkey" FOREIGN KEY ("personId") REFERENCES "Person"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
