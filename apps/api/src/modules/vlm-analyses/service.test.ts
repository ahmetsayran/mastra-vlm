import { afterAll, beforeAll, describe, expect, it, spyOn } from 'bun:test';
import { VlmAnalysesService } from './service';

describe('VlmAnalysesService.handleAgentError', () => {
  const consoleError = spyOn(console, 'error');

  // Beklenen hatalar test çıktısını doldurmasın
  beforeAll(() => {
    consoleError.mockImplementation(() => undefined);
  });

  afterAll(() => {
    consoleError.mockRestore();
  });

  it.each([
    ['soru filtreye takılırsa', undefined, true, 400],
    ['istek sınırı dolarsa', { statusCode: 429, isRetryable: true }, false, 429],
    ['servise geçici olarak ulaşılamazsa', { statusCode: 503, isRetryable: true }, false, 503],
    ['başka bir hata olursa', { statusCode: 401, isRetryable: false }, false, 502],
    ['hata bilgisi yoksa', undefined, false, 502],
  ])('%s doğru HTTP kodunu döndürür', (_, error, blocked, status) => {
    expect(() =>
      VlmAnalysesService['handleAgentError'](error, blocked, 'Görsel analiz edilemedi'),
    ).toThrow(expect.objectContaining({ status }));
  });
});

describe('VlmAnalysesService.getCacheKey', () => {
  const image = new Uint8Array([1, 2, 3]);
  const key = VlmAnalysesService['getCacheKey'](image, 'Bu nedir?', 'tr', 'user-1');

  it('aynı istek için aynı anahtarı üretir', () => {
    expect(VlmAnalysesService['getCacheKey'](image, 'Bu nedir?', 'tr', 'user-1')).toBe(key);
  });

  it('fotoğraf, soru, dil veya kullanıcı değişirse farklı anahtar üretir', () => {
    const keys = [
      VlmAnalysesService['getCacheKey'](new Uint8Array([1, 2, 4]), 'Bu nedir?', 'tr', 'user-1'),
      VlmAnalysesService['getCacheKey'](image, 'Ne renk?', 'tr', 'user-1'),
      VlmAnalysesService['getCacheKey'](image, 'Bu nedir?', 'en', 'user-1'),
      VlmAnalysesService['getCacheKey'](image, 'Bu nedir?', 'tr', 'user-2'),
    ];

    expect(new Set([key, ...keys]).size).toBe(5);
  });
});
