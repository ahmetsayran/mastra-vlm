import { useQuery } from '@tanstack/react-query';
import { vlmAnalysisQueryOptions } from '../queries/vlm-analysis-queries';

/**
 * Single VLM Analysis Hook
 */
export function useVlmAnalysis(uuid: string) {
  const {
    data: vlmAnalysis,
    isLoading,
    error,
    refetch,
  } = useQuery({
    ...vlmAnalysisQueryOptions(uuid),
    enabled: !!uuid,
  });

  return {
    // State
    vlmAnalysis,
    isLoading,
    error,

    // Actions
    refetch,
  };
}
