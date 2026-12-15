import { Mastra } from '@mastra/core';
import { PostgresStore } from '@mastra/pg';
import { vlmAgent } from './agents/vlm-agent';
import { vlmChatAgent } from './agents/vlm-chat-agent';
import { vlmSummaryAgent } from './agents/vlm-summary-agent';
import { vlmSummaryWorkflow } from './workflows/vlm-summary-workflow';

export const mastra = new Mastra({
  agents: { vlmAgent, vlmChatAgent, vlmSummaryAgent },
  workflows: { vlmSummaryWorkflow },
  storage: new PostgresStore({
    id: 'mastra-storage',
    connectionString: process.env.DATABASE_URL!,
    // Prisma'nın yönettiği "public" şemasından ayrı tutulur (migrate drift oluşmaması için)
    schemaName: 'mastra',
  }),
});
