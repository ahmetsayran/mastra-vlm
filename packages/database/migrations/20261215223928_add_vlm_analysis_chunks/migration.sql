-- CreateTable
CREATE TABLE "vlm_analysis_chunks" (
    "id" SERIAL NOT NULL,
    "vlm_analysis_id" INTEGER NOT NULL,
    "position" INTEGER NOT NULL,
    "content" TEXT NOT NULL,
    "embedding" vector(2048) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "vlm_analysis_chunks_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "vlm_analysis_chunks_vlm_analysis_id_position_key" ON "vlm_analysis_chunks"("vlm_analysis_id", "position");

-- AddForeignKey
ALTER TABLE "vlm_analysis_chunks" ADD CONSTRAINT "vlm_analysis_chunks_vlm_analysis_id_fkey" FOREIGN KEY ("vlm_analysis_id") REFERENCES "vlm_analyses"("id") ON DELETE CASCADE ON UPDATE CASCADE;
