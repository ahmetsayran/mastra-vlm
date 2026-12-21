import { ConfirmDialog } from '#/components/confirm-dialog';
import { DataTable } from '#/components/data-table';
import { LanguageSwitch } from '#/components/language-switch';
import { Header } from '#/components/layout/header';
import { PageContainer } from '#/components/layout/page-container';
import { ProfileDropdown } from '#/components/profile-dropdown';
import { ThemeSwitch } from '#/components/theme-switch';
import { Button } from '#/components/ui/button';
import { Card, CardContent } from '#/components/ui/card';
import { useNavigate } from '@tanstack/react-router';
import { type PaginationState } from '@tanstack/react-table';
import { Plus } from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { createVlmAnalysisColumns } from '../columns';
import { VlmAnalysisUploadModal } from '../components';
import { useVlmAnalyses } from '../hooks';
import type { VlmAnalysis, VlmAnalysisOutput } from '../types';

export default function VlmAnalysesIndexPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  // Pagination state
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  });

  // Modal states
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [streamOutput, setStreamOutput] = useState<Partial<VlmAnalysisOutput>>();
  const [createdUuid, setCreatedUuid] = useState<string>();
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [analysisToDelete, setAnalysisToDelete] = useState<VlmAnalysis | null>(null);

  // Fetch VLM analyses
  const {
    vlmAnalyses,
    meta,
    isLoading,
    createVlmAnalysisAsync,
    resetCreate,
    deleteVlmAnalysis,
    isCreating,
    isDeleting,
    canRetry,
  } = useVlmAnalyses({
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

  const handleDeleteClick = useCallback((analysis: VlmAnalysis) => {
    setAnalysisToDelete(analysis);
    setDeleteDialogOpen(true);
  }, []);

  const handleConfirmDelete = () => {
    if (analysisToDelete) {
      deleteVlmAnalysis(analysisToDelete.uuid);
      setDeleteDialogOpen(false);
      setAnalysisToDelete(null);
    }
  };

  // CRUD operations
  const handleUpload = async (file: File, prompt: string | undefined) => {
    setStreamOutput(undefined);
    setCreatedUuid(undefined);
    try {
      const uuid = await createVlmAnalysisAsync({ file, prompt, onResult: setStreamOutput });
      setCreatedUuid(uuid);
    } catch {
      // Hata mesajı hook'ta gösterilir; yarım kalan sonuç temizlenir
      setStreamOutput(undefined);
    }
  };

  // Akış bitip sonuç ekrana tamamen yazılınca detay sayfasına geçilir
  const handleRevealEnd = useCallback(() => {
    if (createdUuid) navigate({ to: '/vlm-analyses/$uuid', params: { uuid: createdUuid } });
  }, [createdUuid, navigate]);

  const handleUploadModalOpenChange = (open: boolean) => {
    setUploadModalOpen(open);
    if (!open) {
      setStreamOutput(undefined);
      setCreatedUuid(undefined);
      resetCreate();
    }
  };

  // Create columns with actions
  const columns = useMemo(
    () =>
      createVlmAnalysisColumns({
        onView: handleView,
        onDelete: handleDeleteClick,
      }),
    [handleView, handleDeleteClick, t],
  );

  return (
    <>
      <Header>
        <div className="ml-auto flex items-center space-x-4">
          <LanguageSwitch />
          <ThemeSwitch />
          <ProfileDropdown />
        </div>
      </Header>

      <PageContainer>
        <div className="flex flex-col space-y-6">
          {/* Header */}
          <div className="flex flex-col space-y-4">
            <div className="flex items-center justify-between">
              <h1 className="text-2xl font-bold">{t('vlmAnalyses.title')}</h1>
              <Button onClick={() => setUploadModalOpen(true)}>
                <Plus className="w-4 h-4 mr-2" />
                {t('vlmAnalyses.newAnalysis')}
              </Button>
            </div>
            <p className="text-muted-foreground">{t('vlmAnalyses.description')}</p>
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
                emptyMessage={t('vlmAnalyses.empty')}
              />
            </CardContent>
          </Card>

          {/* Pagination Info */}
          {meta && (
            <div className="text-sm text-muted-foreground">
              {t('vlmAnalyses.pagination', {
                total: meta.total,
                start: pagination.pageIndex * pagination.pageSize + 1,
                end: Math.min((pagination.pageIndex + 1) * pagination.pageSize, meta.total),
              })}
            </div>
          )}

          {/* Modals */}
          <VlmAnalysisUploadModal
            open={uploadModalOpen}
            onOpenChange={handleUploadModalOpenChange}
            onUpload={handleUpload}
            isUploading={isCreating || Boolean(createdUuid)}
            canRetry={canRetry}
            streamOutput={streamOutput}
            onRevealEnd={handleRevealEnd}
          />

          <ConfirmDialog
            open={deleteDialogOpen}
            onOpenChange={setDeleteDialogOpen}
            title={t('vlmAnalyses.delete.title')}
            desc={t('vlmAnalyses.delete.description')}
            cancelBtnText={t('vlmAnalyses.delete.cancel')}
            confirmText={t('vlmAnalyses.delete.confirm')}
            destructive
            handleConfirm={handleConfirmDelete}
            isLoading={isDeleting}
          />
        </div>
      </PageContainer>
    </>
  );
}
