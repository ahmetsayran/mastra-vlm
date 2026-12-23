import { FileLibraryAssetType } from '@onlyjs/db/client';
import { VlmAnalysisPlain } from '@onlyjs/db/prismabox/VlmAnalysis';
import { t } from 'elysia';
import { type ControllerHook, errorResponseDto, uuidValidation } from '../../utils';
import { paginationQueryDto, paginationResponseDto } from '../../utils/pagination';
import { FILE_LIBRARY_ASSET_TYPE_RULES } from '../file-library-assets/constants';

export const vlmAnalysisResponseDto = t.Composite([
  VlmAnalysisPlain,
  t.Object({
    image: t.Object({
      uuid: t.String(),
      path: t.String(),
    }),
    // Arama hazırlığı bitti mi (sohbet, geçmiş analizlerde bu parçalarla arama yapar)
    isSearchable: t.Boolean(),
  }),
]);

export const vlmAnalysisIndexDto = {
  query: t.Object({
    ...paginationQueryDto.properties,
  }),
  response: {
    200: paginationResponseDto(vlmAnalysisResponseDto),
  },
  detail: {
    summary: 'Index',
    description: 'Kullanıcının görsel analizlerinin listesini döndürür',
  },
} satisfies ControllerHook;

export const vlmAnalysisShowDto = {
  params: t.Object({
    uuid: uuidValidation,
  }),
  response: { 200: vlmAnalysisResponseDto, 404: errorResponseDto[404] },
  detail: {
    summary: 'Show',
    description: 'Görsel analiz detayını döndürür',
  },
} satisfies ControllerHook;

export const vlmAnalysisCreateInputDto = t.Object({
  // Dosya içeriği (file-type) VLM_IMAGE kuralındaki formatlara göre doğrulanır
  file: t.File({
    type: FILE_LIBRARY_ASSET_TYPE_RULES[FileLibraryAssetType.VLM_IMAGE].validationRules
      .allowedMimeTypes,
  }),
  prompt: t.Optional(t.String({ minLength: 1, maxLength: 2000 })),
  // Yanıt dili (web'deki dil seçimi)
  language: t.Optional(t.Union([t.Literal('tr'), t.Literal('en')])),
});

export const vlmAnalysisCreateDto = {
  body: vlmAnalysisCreateInputDto,
  response: {
    400: errorResponseDto[400],
    422: errorResponseDto[422],
    429: errorResponseDto[429],
    502: errorResponseDto[502],
    503: errorResponseDto[503],
  },
  detail: {
    summary: 'Create',
    description:
      'Görseli yükler, VLM agent ile analiz eder; yapılandırılmış JSON yanıt NDJSON akışı olarak döner, akış bitince sonuç kaydedilir',
  },
} satisfies ControllerHook;

export const vlmAnalysisDestroyDto = {
  ...vlmAnalysisShowDto,
  response: { 200: t.Object({ message: t.String() }), 404: errorResponseDto[404] },
  detail: {
    summary: 'Destroy',
    description: 'Görsel analizini fotoğrafı ve sohbetiyle birlikte siler',
  },
} satisfies ControllerHook;

export const vlmAnalysisEmbedDto = {
  ...vlmAnalysisShowDto,
  response: {
    200: t.Object({ message: t.String() }),
    404: errorResponseDto[404],
    429: errorResponseDto[429],
    502: errorResponseDto[502],
    503: errorResponseDto[503],
  },
  detail: {
    summary: 'Embed',
    description: 'Görsel analizinin arama hazırlığını tekrar dener',
  },
} satisfies ControllerHook;

export const vlmAnalysisMessageResponseDto = t.Object({
  id: t.String(),
  role: t.Union([t.Literal('user'), t.Literal('assistant')]),
  content: t.String(),
  createdAt: t.Date(),
});

export const vlmAnalysisMessageIndexDto = {
  params: t.Object({
    uuid: uuidValidation,
  }),
  response: { 200: t.Array(vlmAnalysisMessageResponseDto), 404: errorResponseDto[404] },
  detail: {
    summary: 'Messages',
    description: 'Görsel analizi hakkındaki sohbet mesajlarını döndürür',
  },
} satisfies ControllerHook;

export const vlmAnalysisMessageCreateInputDto = t.Object({
  message: t.String({ minLength: 1, maxLength: 2000 }),
  // Yanıt dili (web'deki dil seçimi)
  language: t.Optional(t.Union([t.Literal('tr'), t.Literal('en')])),
});

export const vlmAnalysisMessageCreateDto = {
  params: t.Object({
    uuid: uuidValidation,
  }),
  body: vlmAnalysisMessageCreateInputDto,
  response: {
    400: errorResponseDto[400],
    404: errorResponseDto[404],
    422: errorResponseDto[422],
    429: errorResponseDto[429],
    502: errorResponseDto[502],
    503: errorResponseDto[503],
  },
  detail: {
    summary: 'Create Message',
    description:
      'Görsel hakkında soru sorar; cevap metin akışı olarak döner, mesajlar sohbet hafızasına kaydedilir',
  },
} satisfies ControllerHook;
