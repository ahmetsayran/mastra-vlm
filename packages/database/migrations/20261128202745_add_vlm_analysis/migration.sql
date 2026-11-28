-- AlterEnum
ALTER TYPE "file_library_asset_type" ADD VALUE 'VLM_IMAGE';

-- CreateTable
CREATE TABLE "vlm_analyses" (
    "id" SERIAL NOT NULL,
    "uuid" TEXT NOT NULL,
    "prompt" TEXT NOT NULL,
    "result" TEXT NOT NULL,
    "model" VARCHAR(255) NOT NULL,
    "image_asset_id" INTEGER NOT NULL,
    "created_by_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "vlm_analyses_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "vlm_analyses_uuid_key" ON "vlm_analyses"("uuid");

-- CreateIndex
CREATE INDEX "vlm_analyses_created_by_id_idx" ON "vlm_analyses"("created_by_id");

-- CreateIndex
CREATE INDEX "vlm_analyses_image_asset_id_idx" ON "vlm_analyses"("image_asset_id");

-- CreateIndex
CREATE INDEX "vlm_analyses_deleted_at_idx" ON "vlm_analyses"("deleted_at");

-- AddForeignKey
ALTER TABLE "vlm_analyses" ADD CONSTRAINT "vlm_analyses_image_asset_id_fkey" FOREIGN KEY ("image_asset_id") REFERENCES "file_library_assets"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vlm_analyses" ADD CONSTRAINT "vlm_analyses_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
