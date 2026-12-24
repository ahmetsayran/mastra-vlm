import { api } from '#/lib/api';
import i18n from '#/lib/i18n';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { vlmAnalysisKeys, vlmAnalysisQueryOptions } from '../queries/vlm-analysis-queries';

/**
 * Single VLM Analysis Hook
 */
export function useVlmAnalysis(uuid: string) {
  const queryClient = useQueryClient();

  const {
    data: vlmAnalysis,
    isLoading,
    error,
    refetch,
  } = useQuery({
    ...vlmAnalysisQueryOptions(uuid),
    enabled: !!uuid,
    // Arama hazırlığı arka planda bitene kadar analiz 5 saniyede bir yenilenir
    refetchInterval: ({ state }) => (state.data?.isSearchable === false ? 5000 : false),
  });

  // ====================================================================
  // 🔄 EMBED (arama hazırlığını tekrar dene)
  // ====================================================================
  const embedMutation = useMutation({
    mutationFn: async () => {
      const response = await api['vlm-analyses']({ uuid }).embed.post();

      if (response.error) {
        throw new Error(i18n.t('vlmAnalyses.embedError'));
      }

      return response.data;
    },
    onSuccess: () => {
      toast.success(i18n.t('vlmAnalyses.embedSuccess'));
      return queryClient.invalidateQueries({ queryKey: vlmAnalysisKeys.detail(uuid), exact: true });
    },
    onError: (error) => {
      console.error('Failed to embed VLM analysis:', error);
      toast.error(error instanceof Error ? error.message : i18n.t('vlmAnalyses.embedError'));
    },
  });

  return {
    // State
    vlmAnalysis,
    isLoading,
    error,

    // Actions
    embedVlmAnalysis: embedMutation.mutate,
    refetch,

    // Mutation states
    isEmbedding: embedMutation.isPending,
  };
}
