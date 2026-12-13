import { RegexFilterProcessor, UnicodeNormalizer } from '@mastra/core/processors';

// Giriş filtreleri: metin normalize edilir, talimatları değiştirmeye çalışan sorular engellenir
export const vlmInputProcessors = [
  new UnicodeNormalizer({ stripControlChars: true }),
  new RegexFilterProcessor({
    rules: [
      {
        name: 'prompt-injection-tr',
        pattern:
          /talimat(?:lar)?ı\s+(?:yok\s+say|unut|görmezden\s+gel)|sistem\s+(?:promptunu|talimatlarını)\s+(?:göster|yaz)/gi,
      },
      {
        name: 'prompt-injection-en',
        pattern:
          /(?:ignore|disregard|forget)\s+(?:all\s+)?(?:the\s+)?(?:previous|prior|above|your)?\s*instructions|(?:reveal|show|print)\s+(?:your\s+)?system\s+prompt/gi,
      },
    ],
    strategy: 'block',
    phase: 'input',
  }),
];

// Çıkış filtresi: cevaptaki anahtar ve şifre benzeri bilgiler gizlenir
export const vlmOutputProcessors = [
  new RegexFilterProcessor({
    rules: [
      { name: 'api-key', pattern: /\bsk-[a-zA-Z0-9_-]{20,}/g, replacement: '[API_KEY]' },
      {
        name: 'bearer-token',
        pattern: /Bearer\s+[a-zA-Z0-9_\-.]+/gi,
        replacement: '[BEARER_TOKEN]',
      },
      { name: 'aws-key', pattern: /(?:AKIA|ASIA)[A-Z0-9]{16}/g, replacement: '[AWS_KEY]' },
      {
        name: 'password',
        pattern: /((?:password|passwd|şifre|parola)\s*[:=]\s*)[^\s"'\\,]+/gi,
        replacement: '$1[PASSWORD]',
      },
    ],
    strategy: 'redact',
    phase: 'output',
  }),
];
