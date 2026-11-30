import { VlmAnalysesIndexPage, vlmAnalysesListQueryOptions } from '#/features/vlm-analyses';
import { PERMISSIONS } from '#/lib/auth';
import i18n from '#/lib/i18n';
import { guards } from '#/lib/router/guards';
import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/_authenticated/vlm-analyses/')({
  beforeLoad: ({ context }) => {
    guards.requirePermission(context, {
      permissions: PERMISSIONS.VLM.USE,
    });
  },
  loader: ({ context }) => {
    return context.queryClient.ensureQueryData(
      vlmAnalysesListQueryOptions({ page: 1, perPage: 10 }),
    );
  },
  component: VlmAnalysesIndexPage,
  pendingComponent: () => (
    <div className="flex items-center justify-center h-screen">
      <div className="text-muted-foreground">{i18n.t('vlmAnalyses.loadingList')}</div>
    </div>
  ),
});
