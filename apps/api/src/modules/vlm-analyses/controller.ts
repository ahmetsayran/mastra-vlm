import { Elysia } from 'elysia';
import { dtoWithMiddlewares } from '../../utils';
import { PaginationService } from '../../utils/pagination';
import { AuditLogAction, AuditLogEntity, withAuditLog } from '../audit-logs';
import { auth, dtoWithPermission, PERMISSIONS, withPermission } from '../auth';
import { VLM_ANALYSIS_UUID_HEADER } from './constants';
import { vlmAnalysesCron } from './cron';
import {
  vlmAnalysisCreateDto,
  vlmAnalysisDestroyDto,
  vlmAnalysisEmbedDto,
  vlmAnalysisIndexDto,
  vlmAnalysisMessageCreateDto,
  vlmAnalysisMessageIndexDto,
  vlmAnalysisShowDto,
} from './dtos';
import { VlmAnalysisFormatter } from './formatters';
import { VlmAnalysesService } from './service';

const app = new Elysia({ prefix: '/vlm-analyses', tags: ['VLM Analysis'] })
  .use(vlmAnalysesCron)
  .use(auth())
  .get(
    '/',
    async ({ query, user }) => {
      const { data, total } = await VlmAnalysesService.index(query, user.id);
      return PaginationService.createPaginatedResponse({
        data,
        total,
        query,
        formatter: VlmAnalysisFormatter.response,
      });
    },
    dtoWithPermission(vlmAnalysisIndexDto, PERMISSIONS.VLM.USE),
  )
  .get(
    '/:uuid',
    async ({ params, user }) => {
      const vlmAnalysis = await VlmAnalysesService.show(params.uuid, user.id);
      return VlmAnalysisFormatter.response(vlmAnalysis);
    },
    dtoWithPermission(vlmAnalysisShowDto, PERMISSIONS.VLM.USE),
  )
  .post(
    '/',
    async ({ body, user }) => {
      const { uuid, stream } = await VlmAnalysesService.store(body, user.id);

      // Analiz JSON'u satır satır (NDJSON) akar; kaydın uuid'si başlıkta döner
      return new Response(stream, {
        headers: {
          'Content-Type': 'application/x-ndjson; charset=utf-8',
          [VLM_ANALYSIS_UUID_HEADER]: uuid,
        },
      });
    },
    dtoWithMiddlewares(
      vlmAnalysisCreateDto,
      withPermission(PERMISSIONS.VLM.USE),
      withAuditLog({
        actionType: AuditLogAction.CREATE,
        entityType: AuditLogEntity.VLM_ANALYSIS,
        getEntityUuid: (ctx) => {
          // @ts-ignore
          const response = ctx.response as Response;
          return response.headers.get(VLM_ANALYSIS_UUID_HEADER) ?? '';
        },
        getDescription: () => 'Görsel analizi istendi',
      }),
    ),
  )
  .delete(
    '/:uuid',
    async ({ params, user }) => {
      await VlmAnalysesService.destroy(params.uuid, user.id);
      return { message: 'Analiz başarıyla silindi' };
    },
    dtoWithMiddlewares(
      vlmAnalysisDestroyDto,
      withPermission(PERMISSIONS.VLM.USE),
      withAuditLog({
        actionType: AuditLogAction.DELETE,
        entityType: AuditLogEntity.VLM_ANALYSIS,
        getEntityUuid: ({ params }) => params.uuid!,
        getDescription: () => 'Görsel analizi silindi',
      }),
    ),
  )
  .post(
    '/:uuid/embed',
    async ({ params, user }) => {
      await VlmAnalysesService.embed(params.uuid, user.id);
      return { message: 'Arama hazırlığı tamamlandı' };
    },
    dtoWithMiddlewares(
      vlmAnalysisEmbedDto,
      withPermission(PERMISSIONS.VLM.USE),
      withAuditLog({
        actionType: AuditLogAction.UPDATE,
        entityType: AuditLogEntity.VLM_ANALYSIS,
        getEntityUuid: ({ params }) => params.uuid!,
        getDescription: () => 'Görsel analizinin arama hazırlığı tekrar denendi',
      }),
    ),
  )
  .get(
    '/:uuid/messages',
    async ({ params, user }) => {
      const messages = await VlmAnalysesService.messages(params.uuid, user.id);
      // Yalnızca metni olan mesajlar gösterilir (araç çağrısı adımları atlanır)
      return messages.map(VlmAnalysisFormatter.message).filter((message) => message.content);
    },
    dtoWithPermission(vlmAnalysisMessageIndexDto, PERMISSIONS.VLM.USE),
  )
  .post(
    '/:uuid/messages',
    async ({ params, body, user }) => {
      const stream = await VlmAnalysesService.storeMessage(params.uuid, body, user.id);

      // Cevap metni parça parça akar
      return new Response(stream, {
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      });
    },
    dtoWithMiddlewares(
      vlmAnalysisMessageCreateDto,
      withPermission(PERMISSIONS.VLM.USE),
      withAuditLog({
        actionType: AuditLogAction.UPDATE,
        entityType: AuditLogEntity.VLM_ANALYSIS,
        getEntityUuid: ({ params }) => params.uuid!,
        getDescription: () => 'Görsel analizine soru soruldu',
      }),
    ),
  );

export default app;
