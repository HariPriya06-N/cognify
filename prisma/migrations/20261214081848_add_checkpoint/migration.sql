-- CreateEnum
CREATE TYPE "CheckpointItem" AS ENUM ('RESOURCE', 'NOTE');

-- CreateTable
CREATE TABLE "Checkpoint" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "lastResourceId" TEXT,
    "lastNoteId" TEXT,
    "lastItemType" "CheckpointItem" NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Checkpoint_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Checkpoint_workspaceId_key" ON "Checkpoint"("workspaceId");

-- AddForeignKey
ALTER TABLE "Checkpoint" ADD CONSTRAINT "Checkpoint_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Checkpoint" ADD CONSTRAINT "Checkpoint_lastResourceId_fkey" FOREIGN KEY ("lastResourceId") REFERENCES "Resource"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Checkpoint" ADD CONSTRAINT "Checkpoint_lastNoteId_fkey" FOREIGN KEY ("lastNoteId") REFERENCES "Note"("id") ON DELETE SET NULL ON UPDATE CASCADE;
