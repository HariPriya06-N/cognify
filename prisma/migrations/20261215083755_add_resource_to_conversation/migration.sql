-- AlterTable
ALTER TABLE "AIConversation" ADD COLUMN     "resourceId" TEXT;

-- CreateIndex
CREATE INDEX "AIConversation_resourceId_idx" ON "AIConversation"("resourceId");

-- AddForeignKey
ALTER TABLE "AIConversation" ADD CONSTRAINT "AIConversation_resourceId_fkey" FOREIGN KEY ("resourceId") REFERENCES "Resource"("id") ON DELETE CASCADE ON UPDATE CASCADE;
