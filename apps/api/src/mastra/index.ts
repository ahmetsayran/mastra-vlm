import { Mastra } from '@mastra/core';
import { PostgresStore } from '@mastra/pg';
import { vlmAgent } from './agents/vlm-agent';

export const mastra = new Mastra({
  agents: { vlmAgent },
  storage: new PostgresStore({
    id: 'mastra-storage',
    connectionString: process.env.DATABASE_URL!,
    // Prisma'nın yönettiği "public" şemasından ayrı tutulur (migrate drift oluşmaması için)
    schemaName: 'mastra',
  }),
});
