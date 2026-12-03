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
    422: errorResponseDto[422],
  },
  detail: {
    summary: 'Create',
    description:
      'Görseli yükler, VLM agent ile analiz eder; yapılandırılmış JSON yanıt NDJSON akışı olarak döner, akış bitince sonuç kaydedilir',
  },
} satisfies ControllerHook;
