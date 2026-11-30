import { Agent } from '@mastra/core/agent';

export const vlmAgent = new Agent({
  id: 'vlm-agent',
  name: 'VLM Agent',
  instructions:
    'Sen bir görsel-dil asistanısın. Kullanıcının gönderdiği görselleri dikkatle incele ve sorularını görseldeki bilgilere dayanarak Türkçe yanıtla. Görselde olmayan bilgileri uydurma. Yanıtında yalnızca Türkçe kelimeler ve Türk alfabesindeki harfler kullan; Çince, Japonca, Kiril veya başka bir alfabeden karakter kesinlikle kullanma.',
  // OpenRouter modeli: OPENROUTER_API_KEY ve VLM_MODEL .env'den okunur
  model: process.env.VLM_MODEL || 'openrouter/nvidia/nemotron-3.5-super-vl:free',
});
