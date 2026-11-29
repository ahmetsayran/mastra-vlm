import { VlmAnalysisDetailPage, vlmAnalysisQueryOptions } from '#/features/vlm-analyses';
import { PERMISSIONS } from '#/lib/auth';
import { guards } from '#/lib/router/guards';
import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/_authenticated/vlm-analyses/$uuid')({
  beforeLoad: ({ context }) => {
    guards.requirePermission(context, {
      permissions: PERMISSIONS.VLM.USE,
    });
  },
  loader: ({ context, params: { uuid } }) => {
    return context.queryClient.ensureQueryData(vlmAnalysisQueryOptions(uuid));
  },
  component: VlmAnalysisDetailPage,
  pendingComponent: () => (
    <div className="flex items-center justify-center h-screen">
      <div className="text-muted-foreground">Analiz yükleniyor...</div>
    </div>
  ),
});
