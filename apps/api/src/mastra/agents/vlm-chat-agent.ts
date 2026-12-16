import { Agent } from '@mastra/core/agent';
import { Memory } from '@mastra/memory';
import { vlmInputProcessors, vlmOutputProcessors } from '../processors/vlm-processors';
import { vlmAnalysesTool } from '../tools/vlm-analyses-tool';
import { vlmSummaryWorkflow } from '../workflows/vlm-summary-workflow';

const INSTRUCTIONS =
  'Sen bir görsel-dil asistanısın. Kullanıcıyla daha önce analiz edilmiş bir görsel hakkında sohbet ediyorsun; görsel ve analizi sana bağlam olarak verilir. Soruları görseldeki bilgilere ve önceki mesajlara dayanarak kısa ve net yanıtla. Görselde olmayan bilgileri uydurma. Düz metin yaz, markdown kullanma.';

// Araç çağırma: diğer görsellerin analizleri yalnızca kullanıcı sorduğunda getirilir
const TOOL_INSTRUCTIONS =
  'Kullanıcı daha önce yüklediği diğer görsellerle ilgili bir şey sorarsa vlmAnalysesTool aracını çağır ve cevabı aracın sonucuna dayanarak yaz; bütün görsellerinin genel özetini isterse bunun yerine workflow-vlmSummaryWorkflow aracını çağır. Aracı çağıracağını söyleyen bir cevap yazma. Kullanıcı diğer görsellerini sormadıysa araç çağırma.';

// Yanıt dili isteğin requestContext'indeki "language" değerine göre seçilir
const LANGUAGE_INSTRUCTIONS = {
  tr: 'Yanıtı Türkçe ver. Yanıtında yalnızca Türkçe kelimeler ve Türk alfabesindeki harfler kullan; Çince, Japonca, Kiril veya başka bir alfabeden karakter kesinlikle kullanma.',
  en: 'Answer in English. Use only English words and Latin alphabet letters in your answer; never use Chinese, Japanese, Cyrillic or any other script.',
};

export const vlmChatAgent = new Agent({
  id: 'vlm-chat-agent',
  name: 'VLM Chat Agent',
  instructions: ({ requestContext }) =>
    `${INSTRUCTIONS} ${TOOL_INSTRUCTIONS} ${requestContext.get('language') === 'en' ? LANGUAGE_INSTRUCTIONS.en : LANGUAGE_INSTRUCTIONS.tr}`,
  // OpenRouter modeli: OPENROUTER_API_KEY ve VLM_MODEL .env'den okunur
  model: process.env.VLM_MODEL || 'openrouter/nvidia/nemotron-3.5-super-vl:free',
  tools: { vlmAnalysesTool },
  // Workflow, agent'a "workflow-vlmSummaryWorkflow" adlı araç olarak verilir
  workflows: { vlmSummaryWorkflow },
  // Sohbet hafızası: mesajlar Mastra storage'da saklanır, son 20 mesaj modele bağlam olarak gönderilir
  memory: new Memory({
    options: {
      lastMessages: 20,
    },
  }),
  inputProcessors: vlmInputProcessors,
  outputProcessors: vlmOutputProcessors,
});
