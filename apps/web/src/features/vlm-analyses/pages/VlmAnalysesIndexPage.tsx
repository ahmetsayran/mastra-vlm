import { DataTable } from '#/components/data-table';
import { PageContainer } from '#/components/layout/page-container';
import { Card, CardContent, CardHeader, CardTitle } from '#/components/ui/card';
import { useNavigate } from '@tanstack/react-router';
import { type PaginationState } from '@tanstack/react-table';
import { useState } from 'react';
import { vlmAnalysesColumns } from '../columns';
import { VlmUploadForm } from '../components';
import { useVlmAnalyses } from '../hooks';
import type { VlmAnalysis } from '../types';

export default function VlmAnalysesIndexPage() {
  const navigate = useNavigate();

  // Pagination state
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  });

  // Son yapılan analizin sonucu
  const [lastAnalysis, setLastAnalysis] = useState<VlmAnalysis | null>(null);

  const { vlmAnalyses, meta, isLoading, createVlmAnalysisAsync, isCreating } = useVlmAnalyses({
    page: pagination.pageIndex + 1,
    perPage: pagination.pageSize,
  });

  const handleAnalyze = async (file: File, prompt: string | undefined) => {
    setLastAnalysis(null);
    const analysis = await createVlmAnalysisAsync({ file, prompt });
    setLastAnalysis(analysis);
    setPagination((prev) => ({ ...prev, pageIndex: 0 }));
  };

  const handleRowClick = (analysis: VlmAnalysis) => {
    navigate({ to: '/vlm-analyses/$uuid', params: { uuid: analysis.uuid } });
  };

  return (
    <PageContainer>
      <div className="flex flex-col space-y-6">
        {/* Header */}
        <div className="flex flex-col space-y-2">
          <h1 className="text-2xl font-bold">Fotoğraf Analizi</h1>
          <p className="text-muted-foreground">
            Bir fotoğraf yükleyin, VLM agent'ı fotoğrafı analiz etsin. Geçmiş analizleriniz aşağıda
            listelenir.
          </p>
        </div>

        {/* Upload + Result */}
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Fotoğraf Yükle</CardTitle>
            </CardHeader>
            <CardContent>
              <VlmUploadForm onSubmit={handleAnalyze} isSubmitting={isCreating} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Sonuç</CardTitle>
            </CardHeader>
            <CardContent>
              {isCreating ? (
                <p className="text-muted-foreground">
                  Fotoğraf analiz ediliyor, lütfen bekleyin...
                </p>
              ) : lastAnalysis ? (
                <div className="space-y-3">
                  <p className="text-sm text-muted-foreground">{lastAnalysis.prompt}</p>
                  <p className="whitespace-pre-wrap">{lastAnalysis.result}</p>
                  <p className="text-xs text-muted-foreground">Model: {lastAnalysis.model}</p>
                </div>
              ) : (
                <p className="text-muted-foreground">Henüz analiz yapılmadı.</p>
              )}
            </CardContent>
          </Card>
        </div>

        {/* History */}
        <div className="flex flex-col space-y-2">
          <h2 className="text-xl font-semibold">Geçmiş Analizler</h2>
          <Card>
            <CardContent className="p-0">
              <DataTable
                columns={vlmAnalysesColumns}
                data={vlmAnalyses || []}
                isLoading={isLoading}
                onRowClick={handleRowClick}
                manualPagination
                pageCount={meta?.pageCount ?? -1}
                pagination={pagination}
                onPaginationChange={setPagination}
                emptyMessage="Henüz analiz yok."
              />
            </CardContent>
          </Card>
        </div>
      </div>
    </PageContainer>
  );
}
