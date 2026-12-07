import { createTool } from '@mastra/core/tools';
import prisma from '@onlyjs/db';
import { z } from 'zod';

// Kullanıcının geçmiş analizlerini getirir; kullanıcı isteğin requestContext'indeki "userId" ile belirlenir
export const vlmAnalysesTool = createTool({
  id: 'vlm-analyses',
  description:
    'Kullanıcının daha önce yüklediği görsellerin analizlerini (tarih, tür, özet) getirir. Kullanıcı önceki görselleriyle ilgili bir şey sorduğunda kullan.',
  inputSchema: z.object({}),
  outputSchema: z.object({
    analyses: z.array(
      z.object({
        createdAt: z.string(),
        category: z.string().nullable(),
        summary: z.string(),
      }),
    ),
  }),
  execute: async (_input, { requestContext }) => {
    const vlmAnalyses = await prisma.vlmAnalysis.findMany({
      where: { createdById: requestContext.get('userId') as string, deletedAt: null },
      take: 10,
      orderBy: { createdAt: 'desc' },
    });

    return {
      analyses: vlmAnalyses.map((vlmAnalysis) => {
        const output = vlmAnalysis.output as { category?: string; summary?: string } | null;

        return {
          createdAt: vlmAnalysis.createdAt.toISOString(),
          category: output?.category ?? null,
          // Eski analizlerde yapılandırılmış çıktı yoktur, düz metin sonuç kullanılır
          summary: output?.summary ?? vlmAnalysis.result,
        };
      }),
    };
  },
});
