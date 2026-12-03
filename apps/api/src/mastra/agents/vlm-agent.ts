import { Agent } from '@mastra/core/agent';

const INSTRUCTIONS =
  'Sen bir görsel-dil asistanısın. Kullanıcının gönderdiği görselleri dikkatle incele ve sorularını görseldeki bilgilere dayanarak yanıtla. Görselde olmayan bilgileri uydurma.';

// Yanıt dili isteğin requestContext'indeki "language" değerine göre seçilir
const LANGUAGE_INSTRUCTIONS = {
  tr: 'Yanıtı Türkçe ver; JSON alanlarındaki tüm değerler (listeler dahil) Türkçe olsun. Yanıtında yalnızca Türkçe kelimeler ve Türk alfabesindeki harfler kullan; Çince, Japonca, Kiril veya başka bir alfabeden karakter kesinlikle kullanma.',
  en: 'Answer in English; all JSON field values (including lists) must be in English. Use only English words and Latin alphabet letters in your answer; never use Chinese, Japanese, Cyrillic or any other script.',
};

export const vlmAgent = new Agent({
  id: 'vlm-agent',
  name: 'VLM Agent',
  instructions: ({ requestContext }) =>
    `${INSTRUCTIONS} ${requestContext.get('language') === 'en' ? LANGUAGE_INSTRUCTIONS.en : LANGUAGE_INSTRUCTIONS.tr}`,
  // OpenRouter modeli: OPENROUTER_API_KEY ve VLM_MODEL .env'den okunur
  model: process.env.VLM_MODEL || 'openrouter/nvidia/nemotron-3.5-super-vl:free',
});
