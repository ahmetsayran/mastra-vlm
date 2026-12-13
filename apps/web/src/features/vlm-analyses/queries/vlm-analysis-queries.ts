import { api } from '#/lib/api';
import i18n from '#/lib/i18n';
import { queryOptions } from '@tanstack/react-query';
import type { VlmAnalysis, VlmAnalysisFilters, VlmAnalysisMessage } from '../types';

// ====================================================================
// Query Keys
// ====================================================================
export const vlmAnalysisKeys = {
  all: ['vlm-analyses'] as const,
  lists: () => [...vlmAnalysisKeys.all, 'list'] as const,
  list: (filters?: VlmAnalysisFilters) => [...vlmAnalysisKeys.lists(), filters] as const,
  details: () => [...vlmAnalysisKeys.all, 'detail'] as const,
  detail: (uuid: string) => [...vlmAnalysisKeys.details(), uuid] as const,
  messages: (uuid: string) => [...vlmAnalysisKeys.detail(uuid), 'messages'] as const,
};

// ====================================================================
// 📋 VLM ANALYSES LIST QUERY
// ====================================================================
export const vlmAnalysesListQueryOptions = (filters?: VlmAnalysisFilters) =>
  queryOptions({
    queryKey: vlmAnalysisKeys.list(filters),
    queryFn: async () => {
      const response = await api['vlm-analyses'].get({
        query: filters || {},
      });

      if (response.error) {
        throw new Error(i18n.t('vlmAnalyses.listError'));
      }

      return response.data;
    },
  });

// ====================================================================
// 🔍 VLM ANALYSIS DETAIL QUERY
// ====================================================================
export const vlmAnalysisQueryOptions = (uuid: string) =>
  queryOptions({
    queryKey: vlmAnalysisKeys.detail(uuid),
    queryFn: async () => {
      const response = await api['vlm-analyses']({ uuid }).get();

      if (response.error) {
        throw new Error(i18n.t('vlmAnalyses.detailError'));
      }

      return response.data as VlmAnalysis;
    },
    enabled: !!uuid,
  });

// ====================================================================
// 💬 VLM ANALYSIS MESSAGES QUERY
// ====================================================================
export const vlmAnalysisMessagesQueryOptions = (uuid: string) =>
  queryOptions({
    queryKey: vlmAnalysisKeys.messages(uuid),
    queryFn: async () => {
      const response = await api['vlm-analyses']({ uuid }).messages.get();

      if (response.error) {
        throw new Error(i18n.t('vlmAnalyses.chat.listError'));
      }

      return response.data as VlmAnalysisMessage[];
    },
    enabled: !!uuid,
  });
