import { env } from '#/config/env';
import { api } from '#/lib/api';
import i18n, { type Language } from '#/lib/i18n';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { vlmAnalysesListQueryOptions, vlmAnalysisKeys } from '../queries/vlm-analysis-queries';
import type { VlmAnalysisCreatePayload, VlmAnalysisFilters, VlmAnalysisOutput } from '../types';

// Backend'deki VLM_ANALYSIS_UUID_HEADER ile aynı
const VLM_ANALYSIS_UUID_HEADER = 'X-Vlm-Analysis-Uuid';

// API mesajları Türkçe; seçili dile göre durum koduna karşılık gelen mesaj gösterilir
const CREATE_ERROR_MESSAGES = {
  400: 'vlmAnalyses.promptBlocked',
  422: 'vlmAnalyses.invalidFile',
  429: 'vlmAnalyses.rateLimited',
  503: 'vlmAnalyses.serviceUnavailable',
} as const;

// Aynı istekle tekrar denemenin işe yaramayacağı durum kodları (engellenen soru, geçersiz dosya)
const NON_RETRYABLE_STATUSES = [400, 422];

type VlmAnalysisCreateStreamPayload = Pick<VlmAnalysisCreatePayload, 'file' | 'prompt'> & {
  onResult: (output: Partial<VlmAnalysisOutput>) => void;
};

/**
 * VLM Analyses Hook
 *
 * Analiz listesini getirir, yeni görsel analizi oluşturur ve analiz siler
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
  // ➕ CREATE (görsel yükle + analiz et, JSON yanıt akış olarak okunur)
  // ====================================================================
  const createMutation = useMutation({
    mutationFn: async ({ onResult, ...payload }: VlmAnalysisCreateStreamPayload) => {
      const formData = new FormData();
      formData.append('file', payload.file);
      // Boş prompt gönderilmez
      if (payload.prompt) formData.append('prompt', payload.prompt);
      // Yanıt dili seçili arayüz diline göre gönderilir
      formData.append('language', i18n.language as Language);

      // Akışı okumak için Eden yerine fetch kullanılır
      const response = await fetch(`${env.apiUrl}/vlm-analyses`, {
        method: 'POST',
        body: formData,
        credentials: 'include',
      });

      if (!response.ok || !response.body) {
        const message = i18n.t(
          CREATE_ERROR_MESSAGES[response.status as keyof typeof CREATE_ERROR_MESSAGES] ??
            'vlmAnalyses.createError',
        );
        throw Object.assign(new Error(message), { status: response.status });
      }

      // Her satır o ana kadar oluşmuş kısmi JSON nesnesidir (NDJSON); en sonuncusu gösterilir
      const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
      let buffer = '';
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += value;
          const lines = buffer.split('\n');
          buffer = lines.pop() ?? '';
          const completeLines = lines.filter(Boolean);
          if (completeLines.length > 0)
            onResult(JSON.parse(completeLines[completeLines.length - 1]));
        }
      } catch {
        // Analiz akış başladıktan sonra başarısız olursa bağlantı hatası yerine genel mesaj gösterilir
        throw new Error(i18n.t('vlmAnalyses.createError'));
      }

      return response.headers.get(VLM_ANALYSIS_UUID_HEADER) as string;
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

  // ====================================================================
  // 🗑️ DELETE
  // ====================================================================
  const deleteMutation = useMutation({
    mutationFn: async (uuid: string) => {
      const response = await api['vlm-analyses']({ uuid }).delete();

      if (response.error) {
        throw new Error(i18n.t('vlmAnalyses.deleteError'));
      }

      return response.data;
    },
    onSuccess: (_, uuid) => {
      queryClient.removeQueries({ queryKey: vlmAnalysisKeys.detail(uuid) });
      queryClient.invalidateQueries({ queryKey: vlmAnalysisKeys.lists() });
      toast.success(i18n.t('vlmAnalyses.deleteSuccess'));
    },
    onError: (error) => {
      console.error('Failed to delete VLM analysis:', error);
      toast.error(error instanceof Error ? error.message : i18n.t('vlmAnalyses.deleteError'));
    },
  });

  // Geçici hatalarda aynı istek "Tekrar Dene" ile yeniden gönderilebilir
  const createStatus = (createMutation.error as { status?: number } | null)?.status;
  const canRetry =
    createMutation.isError && !(createStatus && NON_RETRYABLE_STATUSES.includes(createStatus));

  return {
    // State
    vlmAnalyses: vlmAnalysesResponse?.data,
    meta: vlmAnalysesResponse?.meta,
    isLoading,
    error,

    // Actions
    createVlmAnalysisAsync: createMutation.mutateAsync,
    resetCreate: createMutation.reset,
    deleteVlmAnalysis: deleteMutation.mutate,
    refetch,

    // Mutation states
    isCreating: createMutation.isPending,
    isDeleting: deleteMutation.isPending,
    createError: createMutation.error,
    canRetry,
  };
}
