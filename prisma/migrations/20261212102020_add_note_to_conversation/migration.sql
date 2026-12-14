-- AlterTable
ALTER TABLE "AIConversation" ADD COLUMN     "noteId" TEXT;

-- CreateIndex
CREATE INDEX "AIConversation_noteId_idx" ON "AIConversation"("noteId");

-- AddForeignKey
ALTER TABLE "AIConversation" ADD CONSTRAINT "AIConversation_noteId_fkey" FOREIGN KEY ("noteId") REFERENCES "Note"("id") ON DELETE CASCADE ON UPDATE CASCADE;
