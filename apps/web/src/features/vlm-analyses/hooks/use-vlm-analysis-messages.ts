import { env } from '#/config/env';
import i18n, { type Language } from '#/lib/i18n';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { vlmAnalysisKeys, vlmAnalysisMessagesQueryOptions } from '../queries/vlm-analysis-queries';
import type { VlmAnalysisMessageCreatePayload } from '../types';

// API mesajları Türkçe; seçili dile göre durum koduna karşılık gelen mesaj gösterilir
const CREATE_ERROR_MESSAGES = {
  400: 'vlmAnalyses.promptBlocked',
  429: 'vlmAnalyses.rateLimited',
  503: 'vlmAnalyses.serviceUnavailable',
} as const;

// Aynı istekle tekrar denemenin işe yaramayacağı durum kodları (engellenen soru, geçersiz mesaj)
const NON_RETRYABLE_STATUSES = [400, 422];

type VlmAnalysisMessageCreateStreamPayload = Pick<VlmAnalysisMessageCreatePayload, 'message'> & {
  onText: (text: string) => void;
};

/**
 * VLM Analysis Messages Hook
 *
 * Analiz hakkındaki sohbet mesajlarını getirir ve yeni soru gönderir
 */
export function useVlmAnalysisMessages(uuid: string) {
  const queryClient = useQueryClient();

  // ====================================================================
  // 📋 GET LIST
  // ====================================================================
  const {
    data: messages,
    isLoading,
    error,
    refetch,
  } = useQuery({
    ...vlmAnalysisMessagesQueryOptions(uuid),
  });

  // ====================================================================
  // ➕ CREATE (soru gönder, cevap metni akış olarak okunur)
  // ====================================================================
  const createMutation = useMutation({
    mutationFn: async ({ message, onText }: VlmAnalysisMessageCreateStreamPayload) => {
      // Akışı okumak için Eden yerine fetch kullanılır
      const response = await fetch(`${env.apiUrl}/vlm-analyses/${uuid}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        // Yanıt dili seçili arayüz diline göre gönderilir
        body: JSON.stringify({ message, language: i18n.language as Language }),
        credentials: 'include',
      });

      if (!response.ok || !response.body) {
        const message = i18n.t(
          CREATE_ERROR_MESSAGES[response.status as keyof typeof CREATE_ERROR_MESSAGES] ??
            'vlmAnalyses.chat.sendError',
        );
        throw Object.assign(new Error(message), { status: response.status });
      }

      // Cevap metni parça parça gelir; o ana kadar gelen metnin tamamı gösterilir
      const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
      let text = '';
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          text += value;
          onText(text);
        }
      } catch {
        // Cevap akış başladıktan sonra başarısız olursa bağlantı hatası yerine genel mesaj gösterilir
        throw new Error(i18n.t('vlmAnalyses.chat.sendError'));
      }
    },
    onSuccess: () => {
      return queryClient.invalidateQueries({ queryKey: vlmAnalysisKeys.messages(uuid) });
    },
    onError: (error) => {
      console.error('Failed to send VLM analysis message:', error);
      toast.error(error instanceof Error ? error.message : i18n.t('vlmAnalyses.chat.sendError'));
    },
  });

  // Geçici hatalarda aynı istek "Tekrar Dene" ile yeniden gönderilebilir
  const createStatus = (createMutation.error as { status?: number } | null)?.status;
  const canRetry =
    createMutation.isError && !(createStatus && NON_RETRYABLE_STATUSES.includes(createStatus));

  return {
    // State
    messages,
    isLoading,
    error,

    // Actions
    sendMessageAsync: createMutation.mutateAsync,
    refetch,

    // Mutation states
    isSending: createMutation.isPending,
    canRetry,
  };
}
