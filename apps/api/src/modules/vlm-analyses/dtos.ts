import { VlmAnalysisPlain } from '@onlyjs/db/prismabox/VlmAnalysis';
import { t } from 'elysia';
import { type ControllerHook, errorResponseDto, uuidValidation } from '../../utils';
import { paginationQueryDto, paginationResponseDto } from '../../utils/pagination';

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
  file: t.File(),
  prompt: t.Optional(t.String({ minLength: 1, maxLength: 2000 })),
});

export const vlmAnalysisCreateDto = {
  body: vlmAnalysisCreateInputDto,
  response: {
    200: vlmAnalysisResponseDto,
    422: errorResponseDto[422],
    502: errorResponseDto[502],
  },
  detail: {
    summary: 'Create',
    description: 'Görseli yükler, VLM agent ile analiz eder ve sonucu kaydeder',
  },
} satisfies ControllerHook;
