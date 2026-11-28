import type { Static } from 'elysia';
import {
  vlmAnalysisCreateInputDto,
  vlmAnalysisIndexDto,
  vlmAnalysisResponseDto,
  vlmAnalysisShowDto,
} from './dtos';

export type VlmAnalysisCreatePayload = Static<typeof vlmAnalysisCreateInputDto>;
export type VlmAnalysisIndexQuery = Static<(typeof vlmAnalysisIndexDto)['query']>;
export type VlmAnalysisShowParams = Static<(typeof vlmAnalysisShowDto)['params']>;
export type VlmAnalysisShowResponse = Static<typeof vlmAnalysisResponseDto>;
