import { createTool } from '@mastra/core/tools';
import prisma from '@onlyjs/db';
import { z } from 'zod';
import { vlmEmbedder } from '../embedders/vlm-embedder';

// Kullanıcının geçmiş analizlerini getirir; kullanıcı isteğin requestContext'indeki "userId" ile belirlenir
export const vlmAnalysesTool = createTool({
  id: 'vlm-analyses',
  description:
    'Kullanıcının daha önce yüklediği görsellerin analizlerini (tarih, tür, özet) getirir. Kullanıcı önceki görselleriyle ilgili bir şey sorduğunda kullan. Belirli bir şey arıyorsa (ör. "zebra", "çiçek") query alanına yaz; o zaman en benzer analizler getirilir.',
  inputSchema: z.object({
    query: z.string().optional(),
  }),
  outputSchema: z.object({
    analyses: z.array(
      z.object({
        createdAt: z.string(),
        category: z.string().nullable(),
        summary: z.string(),
        content: z.string().optional().describe('Analizin aramayla en çok eşleşen bölümü'),
      }),
    ),
  }),
  execute: async ({ query }, { requestContext }) => {
    const userId = requestContext.get('userId') as string | undefined;

    // Kullanıcı belirtilmediyse (ör. Mastra Studio) hiçbir analiz getirilmez
    if (!userId) {
      return { analyses: [] };
    }

    // Vektör araması: sorgu vektöre çevrilir, en yakın parçası bulunan 5 analiz getirilir
    if (query) {
      const { embeddings } = await vlmEmbedder.doEmbed({ values: [query] });

      const vlmAnalyses = await prisma.$queryRaw<
        { createdAt: Date; category: string | null; summary: string; content: string }[]
      >`
        SELECT "createdAt", "category", "summary", "content"
        FROM (
          SELECT DISTINCT ON ("vlm_analyses"."id")
            "vlm_analyses"."created_at" AS "createdAt",
            "output"->>'category' AS "category",
            COALESCE(NULLIF("output"->>'summary', ''), "result") AS "summary",
            "vlm_analysis_chunks"."content",
            "vlm_analysis_chunks"."embedding" <=> ${JSON.stringify(embeddings[0])}::vector AS "distance"
          FROM "vlm_analyses"
          JOIN "vlm_analysis_chunks" ON "vlm_analysis_id" = "vlm_analyses"."id"
          WHERE "created_by_id" = ${userId} AND "deleted_at" IS NULL
          ORDER BY "vlm_analyses"."id", "distance"
        ) AS "nearest"
        ORDER BY "distance"
        LIMIT 5
      `;

      return {
        analyses: vlmAnalyses.map((vlmAnalysis) => ({
          ...vlmAnalysis,
          createdAt: vlmAnalysis.createdAt.toISOString(),
        })),
      };
    }

    const vlmAnalyses = await prisma.vlmAnalysis.findMany({
      where: { createdById: userId, deletedAt: null },
      take: 10,
      orderBy: { createdAt: 'desc' },
    });

    return {
      analyses: vlmAnalyses.map((vlmAnalysis) => {
        const output = vlmAnalysis.output as { category?: string; summary?: string } | null;

        return {
          createdAt: vlmAnalysis.createdAt.toISOString(),
          category: output?.category ?? null,
          // Eski analizlerde yapılandırılmış çıktı yoktur veya özet boştur, düz metin sonuç kullanılır
          summary: output?.summary || vlmAnalysis.result,
        };
      }),
    };
  },
});
