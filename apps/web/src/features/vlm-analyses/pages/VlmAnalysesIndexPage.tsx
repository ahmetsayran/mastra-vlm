import { DataTable } from '#/components/data-table';
import { PageContainer } from '#/components/layout/page-container';
import { Button } from '#/components/ui/button';
import { Card, CardContent } from '#/components/ui/card';
import { useNavigate } from '@tanstack/react-router';
import { type PaginationState } from '@tanstack/react-table';
import { Plus } from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';
import { createVlmAnalysisColumns } from '../columns';
import { VlmAnalysisUploadModal } from '../components';
import { useVlmAnalyses } from '../hooks';
import type { VlmAnalysis } from '../types';

export default function VlmAnalysesIndexPage() {
  const navigate = useNavigate();

  // Pagination state
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  });

  // Modal states
  const [uploadModalOpen, setUploadModalOpen] = useState(false);

  // Fetch VLM analyses
  const { vlmAnalyses, meta, isLoading, createVlmAnalysisAsync, isCreating } = useVlmAnalyses({
    page: pagination.pageIndex + 1,
    perPage: pagination.pageSize,
  });

  // Action handlers
  const handleView = useCallback(
    (analysis: VlmAnalysis) => {
      navigate({ to: '/vlm-analyses/$uuid', params: { uuid: analysis.uuid } });
    },
    [navigate],
  );

  // CRUD operations
  const handleUpload = async (file: File, prompt: string | undefined) => {
    const analysis = await createVlmAnalysisAsync({ file, prompt });
    handleView(analysis);
  };

  // Create columns with actions
  const columns = useMemo(
    () =>
      createVlmAnalysisColumns({
        onView: handleView,
      }),
    [handleView],
  );

  return (
    <PageContainer>
      <div className="flex flex-col space-y-6">
        {/* Header */}
        <div className="flex flex-col space-y-4">
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-bold">Fotoğraf Analizi</h1>
            <Button onClick={() => setUploadModalOpen(true)}>
              <Plus className="w-4 h-4 mr-2" />
              Yeni Analiz
            </Button>
          </div>
          <p className="text-muted-foreground">
            Bir fotoğraf yükleyin, VLM agent'ı fotoğrafı analiz etsin. Geçmiş analizleriniz aşağıda
            listelenir.
          </p>
        </div>

        {/* Table */}
        <Card>
          <CardContent className="p-0">
            <DataTable
              columns={columns}
              data={vlmAnalyses || []}
              isLoading={isLoading}
              manualPagination
              pageCount={meta?.pageCount ?? -1}
              pagination={pagination}
              onPaginationChange={setPagination}
              emptyMessage="Henüz analiz yok."
            />
          </CardContent>
        </Card>

        {/* Pagination Info */}
        {meta && (
          <div className="text-sm text-muted-foreground">
            {meta.total} analizden {pagination.pageIndex * pagination.pageSize + 1} -{' '}
            {Math.min((pagination.pageIndex + 1) * pagination.pageSize, meta.total)} arası
            gösteriliyor
          </div>
        )}

        {/* Modals */}
        <VlmAnalysisUploadModal
          open={uploadModalOpen}
          onOpenChange={setUploadModalOpen}
          onUpload={handleUpload}
          isUploading={isCreating}
        />
      </div>
    </PageContainer>
  );
}
