import { describe, expect, it } from 'bun:test';
import type { MastraDBMessage } from '@mastra/core/agent/message-list';
import { VlmAnalysisFormatter } from './formatters';

describe('VlmAnalysisFormatter.message', () => {
  it('yalnızca metin kısımlarını bir satır boşlukla birleştirir', () => {
    const message = {
      id: 'message-1',
      role: 'assistant',
      createdAt: new Date(),
      threadId: 'thread-1',
      content: {
        format: 2,
        parts: [
          { type: 'text', text: ' İlk metin ' },
          { type: 'step-start' },
          { type: 'text', text: '  ' },
          { type: 'text', text: 'İkinci metin' },
        ],
      },
    } as MastraDBMessage;

    expect(VlmAnalysisFormatter.message(message)).toEqual({
      id: message.id,
      role: 'assistant',
      createdAt: message.createdAt,
      content: 'İlk metin\n\nİkinci metin',
    });
  });
});
