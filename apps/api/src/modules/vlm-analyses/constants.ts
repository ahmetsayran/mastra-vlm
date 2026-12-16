// Akışla dönen analizin uuid'si bu başlıkta gönderilir
export const VLM_ANALYSIS_UUID_HEADER = 'X-Vlm-Analysis-Uuid';

// Aynı fotoğraf ve soru için kayıtlı analizlerin KV store ayarları
export const VLM_ANALYSIS_KV_NAMESPACE = 'vlm-analyses';
export const VLM_ANALYSIS_KV_TTL = 60 * 60 * 24 * 30; // 30 gün
