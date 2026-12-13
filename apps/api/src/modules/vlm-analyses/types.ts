import type { Static } from 'elysia';
import type { z } from 'zod';
import type { vlmAnalysisOutputSchema } from '../../mastra/schemas/vlm-analysis-output';
import {
  vlmAnalysisCreateInputDto,
  vlmAnalysisIndexDto,
  vlmAnalysisMessageCreateInputDto,
  vlmAnalysisMessageResponseDto,
  vlmAnalysisResponseDto,
  vlmAnalysisShowDto,
} from './dtos';

export type VlmAnalysisCreatePayload = Static<typeof vlmAnalysisCreateInputDto>;
export type VlmAnalysisIndexQuery = Static<(typeof vlmAnalysisIndexDto)['query']>;
export type VlmAnalysisShowParams = Static<(typeof vlmAnalysisShowDto)['params']>;
export type VlmAnalysisShowResponse = Static<typeof vlmAnalysisResponseDto>;
export type VlmAnalysisMessageCreatePayload = Static<typeof vlmAnalysisMessageCreateInputDto>;
export type VlmAnalysisMessageResponse = Static<typeof vlmAnalysisMessageResponseDto>;
export type VlmAnalysisOutput = z.infer<typeof vlmAnalysisOutputSchema>;
