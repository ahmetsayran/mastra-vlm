import { Agent } from '@mastra/core/agent';
import { RegexFilterProcessor, UnicodeNormalizer } from '@mastra/core/processors';
import { vlmAnalysesTool } from '../tools/vlm-analyses-tool';

const INSTRUCTIONS =
  'Sen bir görsel-dil asistanısın. Kullanıcının gönderdiği görselleri dikkatle incele ve sorularını görseldeki bilgilere dayanarak yanıtla. Görselde olmayan bilgileri uydurma.';

// Sınıflandırma: diğer alanlardan önce görselin türü belirlenir
const CATEGORY_INSTRUCTIONS =
  'Önce görselin türünü belirle ve category alanına, yanıt dili ne olursa olsun, yalnızca şu İngilizce değerlerden birini aynen yaz: person (insan), animal (hayvan), nature (bitki, çiçek, manzara), food (yiyecek, içecek), object (eşya, ürün, enstrüman), vehicle (araç), place (bina, mekan), document (fatura, belge, yazılı kağıt), screenshot (bilgisayar veya telefon ekran görüntüsü), chart (grafik, tablo, şema), other (hiçbiri uymuyorsa).';

// Araç çağırma: geçmiş analizler yalnızca kullanıcı sorduğunda getirilir
const TOOL_INSTRUCTIONS =
  'Kullanıcı daha önce yüklediği görsellerle ilgili bir şey sorarsa JSON yazmadan önce vlmAnalysesTool aracını çağır, aracın sonucu gelince answer alanını o bilgiye dayanarak yaz; aracı çağıracağını veya kontrol edeceğini söyleyen bir cevap yazma. Kullanıcı önceki görsellerini sormadıysa aracı çağırma.';

// Yanıt dili isteğin requestContext'indeki "language" değerine göre seçilir
const LANGUAGE_INSTRUCTIONS = {
  tr: 'Yanıtı Türkçe ver; category alanı dışındaki tüm JSON değerleri (listeler dahil) Türkçe olsun. Yanıtında yalnızca Türkçe kelimeler ve Türk alfabesindeki harfler kullan; Çince, Japonca, Kiril veya başka bir alfabeden karakter kesinlikle kullanma.',
  en: 'Answer in English; all JSON field values (including lists) except category must be in English. Use only English words and Latin alphabet letters in your answer; never use Chinese, Japanese, Cyrillic or any other script.',
};

export const vlmAgent = new Agent({
  id: 'vlm-agent',
  name: 'VLM Agent',
  instructions: ({ requestContext }) =>
    `${INSTRUCTIONS} ${CATEGORY_INSTRUCTIONS} ${TOOL_INSTRUCTIONS} ${requestContext.get('language') === 'en' ? LANGUAGE_INSTRUCTIONS.en : LANGUAGE_INSTRUCTIONS.tr}`,
  // OpenRouter modeli: OPENROUTER_API_KEY ve VLM_MODEL .env'den okunur
  model: process.env.VLM_MODEL || 'openrouter/nvidia/nemotron-3.5-super-vl:free',
  tools: { vlmAnalysesTool },
  // Giriş filtreleri: metin normalize edilir, talimatları değiştirmeye çalışan sorular engellenir
  inputProcessors: [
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
  ],
  // Çıkış filtresi: cevaptaki anahtar ve şifre benzeri bilgiler gizlenir
  outputProcessors: [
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
  ],
});
