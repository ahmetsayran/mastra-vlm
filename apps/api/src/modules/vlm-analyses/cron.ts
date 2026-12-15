import { cron } from '@elysiajs/cron';
import { Elysia } from 'elysia';
import { VlmAnalysesService } from './service';

export const vlmAnalysesCron = new Elysia().use(
  cron({
    name: 'embed-vlm-analyses',
    pattern: '0 * * * *', // Her saat başı
    run: async () => {
      try {
        const count = await VlmAnalysesService.embedMissing();
        console.info(`Embedded ${count} VLM analyses`);
      } catch (error) {
        console.error('Failed to embed VLM analyses:', error);
      }
    },
  }),
);
