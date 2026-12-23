import { LanguageSwitch } from '#/components/language-switch';
import { Header } from '#/components/layout/header';
import { PageContainer } from '#/components/layout/page-container';
import { ProfileDropdown } from '#/components/profile-dropdown';
import { ThemeSwitch } from '#/components/theme-switch';
import { Button } from '#/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '#/components/ui/card';
import { Skeleton } from '#/components/ui/skeleton';
import { env } from '#/config/env';
import { IconRefresh } from '@tabler/icons-react';
import { useNavigate, useParams } from '@tanstack/react-router';
import { ArrowLeft } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { VlmAnalysisChat, VlmAnalysisResult } from '../components';
import { useVlmAnalysis } from '../hooks';
import type { VlmAnalysisOutput } from '../types';

export default function VlmAnalysisDetailPage() {
  const { uuid } = useParams({
    from: '/_authenticated/vlm-analyses/$uuid',
  });
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();

  const { vlmAnalysis, isLoading, embedVlmAnalysis, isEmbedding } = useVlmAnalysis(uuid);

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
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="sm" onClick={() => navigate({ to: '/vlm-analyses' })}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              {t('vlmAnalyses.detail.back')}
            </Button>
            <h1 className="text-2xl font-bold">{t('vlmAnalyses.detail.title')}</h1>
          </div>

          {isLoading || !vlmAnalysis ? (
            <Skeleton className="h-96 w-full" />
          ) : (
            <div className="grid gap-6 lg:grid-cols-2">
              <Card>
                <CardContent className="p-4">
                  <img
                    src={`${env.apiUrl}/storage/${vlmAnalysis.image.path}`}
                    alt={t('vlmAnalyses.columns.image')}
                    className="max-h-[32rem] mx-auto rounded-md object-contain bg-muted"
                  />
                </CardContent>
              </Card>

              <div className="flex flex-col gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle>{vlmAnalysis.prompt}</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {/* Eski analizlerde yapılandırılmış çıktı yoktur, düz metin gösterilir */}
                    {vlmAnalysis.output ? (
                      <VlmAnalysisResult output={vlmAnalysis.output as VlmAnalysisOutput} />
                    ) : (
                      <p className="whitespace-pre-wrap">{vlmAnalysis.result}</p>
                    )}
                    <p className="text-xs text-muted-foreground">
                      {t('vlmAnalyses.detail.model')}: {vlmAnalysis.model} ·{' '}
                      {new Date(vlmAnalysis.createdAt).toLocaleString(i18n.language)}
                    </p>
                    {/* Arama hazırlığı arka planda yapılamadıysa buradan tekrar denenir */}
                    {!vlmAnalysis.isSearchable && (
                      <div className="flex items-center justify-between gap-4">
                        <p className="text-sm text-muted-foreground">
                          {t('vlmAnalyses.detail.notSearchable')}
                        </p>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => embedVlmAnalysis()}
                          disabled={isEmbedding}
                        >
                          <IconRefresh size={18} />
                          {t('vlmAnalyses.retry')}
                        </Button>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Fotoğraf hakkında sohbet */}
                <VlmAnalysisChat uuid={vlmAnalysis.uuid} />
              </div>
            </div>
          )}
        </div>
      </PageContainer>
    </>
  );
}
