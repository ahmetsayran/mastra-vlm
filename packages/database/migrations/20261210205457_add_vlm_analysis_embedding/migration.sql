-- CreateExtension
CREATE EXTENSION IF NOT EXISTS "vector";

-- AlterTable
ALTER TABLE "vlm_analyses" ADD COLUMN     "embedding" vector(2048);
