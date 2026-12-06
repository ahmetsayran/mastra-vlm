import { z } from 'zod';

// Analiz cevabının JSON yapısı (structuredOutput şeması)
export const vlmAnalysisOutputSchema = z.object({
  category: z
    .enum([
      'person',
      'animal',
      'nature',
      'food',
      'object',
      'vehicle',
      'place',
      'document',
      'screenshot',
      'chart',
      'other',
    ])
    .describe('Görselin türü (listedeki değerlerden biri)'),
  answer: z
    .string()
    .describe(
      'Kullanıcı görselle ilgili belirli bir soru sorduysa sorunun doğrudan cevabı; yalnızca genel analiz istendiyse boş metin',
    ),
  summary: z.string().describe('Görselin 2-4 cümlelik düz metin özeti (markdown kullanma)'),
  objects: z.array(z.string()).describe('Görselde görülen başlıca nesneler'),
  colors: z.array(z.string()).describe('Görseldeki baskın renkler'),
  visibleText: z
    .string()
    .describe(
      'Yalnızca görselin içinde yazılı olan yazının aynısı (belge, tabela, etiket); görselde yazı yoksa boş metin, özeti buraya yazma',
    ),
});
