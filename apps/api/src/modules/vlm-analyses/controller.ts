import { Elysia } from 'elysia';
import { dtoWithMiddlewares } from '../../utils';
import { PaginationService } from '../../utils/pagination';
import { AuditLogAction, AuditLogEntity, withAuditLog } from '../audit-logs';
import { auth, dtoWithPermission, PERMISSIONS, withPermission } from '../auth';
import { vlmAnalysisCreateDto, vlmAnalysisIndexDto, vlmAnalysisShowDto } from './dtos';
import { VlmAnalysisFormatter } from './formatters';
import { VlmAnalysesService } from './service';

const app = new Elysia({ prefix: '/vlm-analyses', tags: ['VLM Analysis'] })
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
      const vlmAnalysis = await VlmAnalysesService.store(body, user.id);
      return VlmAnalysisFormatter.response(vlmAnalysis);
    },
    dtoWithMiddlewares(
      vlmAnalysisCreateDto,
      withPermission(PERMISSIONS.VLM.USE),
      withAuditLog({
        actionType: AuditLogAction.CREATE,
        entityType: AuditLogEntity.VLM_ANALYSIS,
        getEntityUuid: (ctx) => {
          // @ts-ignore
          const response = ctx.response as ReturnType<typeof VlmAnalysisFormatter.response>;
          return response.uuid;
        },
        getDescription: () => 'Yeni görsel analizi oluşturuldu',
      }),
    ),
  );

export default app;
