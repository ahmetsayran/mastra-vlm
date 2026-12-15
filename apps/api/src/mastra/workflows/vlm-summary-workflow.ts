import { createStep, createWorkflow } from '@mastra/core/workflows';
import prisma from '@onlyjs/db';
import { z } from 'zod';
import { vlmSummaryAgent } from '../agents/vlm-summary-agent';

// Her grupta en fazla bu kadar analiz birlikte özetlenir
const GROUP_SIZE = 30;

// Kullanıcının tüm analizlerini gruplara böler; kullanıcı isteğin requestContext'indeki "userId" ile belirlenir
const groupStep = createStep({
  id: 'group-analyses',
  inputSchema: z.object({}),
  outputSchema: z.array(z.string()),
  execute: async ({ requestContext }) => {
    const userId = requestContext.get('userId') as string | undefined;

    // Kullanıcı belirtilmediyse (ör. Mastra Studio) hiçbir analiz özetlenmez
    if (!userId) {
      return [];
    }

    const vlmAnalyses = await prisma.vlmAnalysis.findMany({
      where: { createdById: userId, deletedAt: null },
      orderBy: { createdAt: 'desc' },
    });

    const summaries = vlmAnalyses.map((vlmAnalysis) => {
      const output = vlmAnalysis.output as { summary?: string } | null;

      // Eski analizlerde yapılandırılmış çıktı yoktur veya özet boştur, düz metin sonuç kullanılır
      return `- ${vlmAnalysis.createdAt.toISOString()}: ${output?.summary || vlmAnalysis.result}`;
    });

    return Array.from({ length: Math.ceil(summaries.length / GROUP_SIZE) }, (_, index) =>
      summaries.slice(index * GROUP_SIZE, (index + 1) * GROUP_SIZE).join('\n'),
    );
  },
});

// Map: her grup ayrı ayrı özetlenir
const mapStep = createStep({
  id: 'summarize-group',
  inputSchema: z.string(),
  outputSchema: z.string(),
  execute: async ({ inputData, requestContext }) => {
    const { text } = await vlmSummaryAgent.generate(inputData, { requestContext });

    return text;
  },
});

// Reduce: grup özetleri tek özette birleştirilir
const reduceStep = createStep({
  id: 'combine-summaries',
  inputSchema: z.array(z.string()),
  outputSchema: z.object({ summary: z.string() }),
  execute: async ({ inputData, requestContext }) => {
    // Tek grup varsa birleştirilecek başka özet yoktur; hiç analiz yoksa özet boş döner
    if (inputData.length <= 1) {
      return { summary: inputData[0] ?? '' };
    }

    const { text } = await vlmSummaryAgent.generate(inputData.join('\n\n'), { requestContext });

    return { summary: text };
  },
});

export const vlmSummaryWorkflow = createWorkflow({
  id: 'vlm-summary',
  description:
    'Kullanıcının daha önce yüklediği tüm görsellerin analizlerini tek bir özette birleştirir. Kullanıcı bütün görsellerinin genel özetini istediğinde kullan.',
  inputSchema: z.object({}),
  outputSchema: z.object({ summary: z.string() }),
})
  .then(groupStep)
  .foreach(mapStep, { concurrency: 3 })
  .then(reduceStep)
  .commit();
