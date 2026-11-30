import { api } from '#/lib/api';
import i18n from '#/lib/i18n';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { vlmAnalysesListQueryOptions, vlmAnalysisKeys } from '../queries/vlm-analysis-queries';
import type { VlmAnalysis, VlmAnalysisCreatePayload, VlmAnalysisFilters } from '../types';

/**
 * VLM Analyses Hook
 *
 * Analiz listesini getirir ve yeni görsel analizi oluşturur
 */
export function useVlmAnalyses(filters?: VlmAnalysisFilters) {
  const queryClient = useQueryClient();

  // ====================================================================
  // 📋 GET LIST (with pagination)
  // ====================================================================
  const {
    data: vlmAnalysesResponse,
    isLoading,
    error,
    refetch,
  } = useQuery({
    ...vlmAnalysesListQueryOptions(filters),
  });

  // ====================================================================
  // ➕ CREATE (görsel yükle + analiz et)
  // ====================================================================
  const createMutation = useMutation({
    mutationFn: async (payload: VlmAnalysisCreatePayload) => {
      // Boş prompt gönderilmez (multipart'ta "undefined" metni olarak gitmesin)
      const response = await api['vlm-analyses'].post(
        payload.prompt ? { file: payload.file, prompt: payload.prompt } : { file: payload.file },
      );

      if (response.error) {
        const errorValue = response.error.value;
        const errorMessage =
          typeof errorValue === 'object' && errorValue !== null && 'message' in errorValue
            ? String(errorValue.message)
            : i18n.t('vlmAnalyses.createError');
        throw new Error(errorMessage);
      }

      return response.data as VlmAnalysis;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: vlmAnalysisKeys.lists() });
      toast.success(i18n.t('vlmAnalyses.createSuccess'));
    },
    onError: (error) => {
      console.error('Failed to create VLM analysis:', error);
      toast.error(error instanceof Error ? error.message : i18n.t('vlmAnalyses.createError'));
    },
  });

  return {
    // State
    vlmAnalyses: vlmAnalysesResponse?.data,
    meta: vlmAnalysesResponse?.meta,
    isLoading,
    error,

    // Actions
    createVlmAnalysisAsync: createMutation.mutateAsync,
    refetch,

    // Mutation states
    isCreating: createMutation.isPending,
    createError: createMutation.error,
  };
}
