import { Button } from '#/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '#/components/ui/card';
import { Input } from '#/components/ui/input';
import { cn } from '#/lib/utils';
import { IconRefresh, IconSend } from '@tabler/icons-react';
import { type FormEvent, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useVlmAnalysisMessages } from '../hooks';

interface VlmAnalysisChatProps {
  uuid: string;
}

function ChatBubble({ role, content }: { role: 'user' | 'assistant'; content: string }) {
  return (
    <div
      className={cn(
        'max-w-[85%] px-3 py-2 break-words whitespace-pre-wrap shadow-lg',
        role === 'user'
          ? 'bg-primary/85 text-primary-foreground self-end rounded-[16px_16px_0_16px]'
          : 'bg-secondary self-start rounded-[16px_16px_16px_0]',
      )}
    >
      {content}
    </div>
  );
}

export function VlmAnalysisChat({ uuid }: VlmAnalysisChatProps) {
  const { t } = useTranslation();
  const [message, setMessage] = useState('');
  // Gönderilen soru ve akışla gelen cevap, sohbet geçmişi yenilenene kadar gösterilir
  const [pendingMessage, setPendingMessage] = useState<string>();
  const [streamText, setStreamText] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);

  const { messages, isLoading, sendMessageAsync, isSending, canRetry } =
    useVlmAnalysisMessages(uuid);

  // Yeni mesaj gelince sohbetin sonuna kaydırılır
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [messages, pendingMessage, streamText]);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const text = message.trim();
    if (!text || isSending) return;

    setMessage('');
    setPendingMessage(text);
    setStreamText('');
    try {
      await sendMessageAsync({ message: text, onText: setStreamText });
    } catch {
      // Hata mesajı hook'ta gösterilir; soru tekrar yazılabilsin diye kutuya geri konur
      setMessage(text);
    } finally {
      setPendingMessage(undefined);
      setStreamText('');
    }
  };

  const isEmpty = !isLoading && !messages?.length && !pendingMessage;

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('vlmAnalyses.chat.title')}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div ref={scrollRef} className="flex max-h-96 flex-col gap-4 overflow-y-auto py-2 pr-2">
          {isEmpty && (
            <p className="text-muted-foreground text-center text-sm">
              {t('vlmAnalyses.chat.empty')}
            </p>
          )}
          {messages?.map((item) => (
            <ChatBubble key={item.id} role={item.role} content={item.content} />
          ))}
          {pendingMessage && (
            <>
              <ChatBubble role="user" content={pendingMessage} />
              <ChatBubble role="assistant" content={streamText || t('vlmAnalyses.chat.thinking')} />
            </>
          )}
        </div>

        <form onSubmit={handleSubmit} className="flex gap-2">
          <Input
            placeholder={t('vlmAnalyses.chat.placeholder')}
            value={message}
            maxLength={2000}
            onChange={(e) => setMessage(e.target.value)}
            disabled={isSending}
          />
          {canRetry ? (
            <Button type="submit" disabled={!message.trim()}>
              <IconRefresh size={18} />
              {t('vlmAnalyses.retry')}
            </Button>
          ) : (
            <Button type="submit" size="icon" disabled={!message.trim() || isSending}>
              <IconSend size={18} />
              <span className="sr-only">{t('vlmAnalyses.chat.send')}</span>
            </Button>
          )}
        </form>
      </CardContent>
    </Card>
  );
}
