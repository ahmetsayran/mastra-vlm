import { Badge } from '#/components/ui/badge';
import { type ReactNode, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { VlmAnalysisOutput } from '../types';

interface VlmAnalysisResultProps {
  output: Partial<VlmAnalysisOutput>;
  // Akış sırasında metin kısa bir gecikmeyle harf harf, akıcı şekilde yazılır
  animated?: boolean;
  onRevealEnd?: () => void;
}

// İlk veri geldikten sonra yazmaya başlamadan önce beklenen süre (ms)
const REVEAL_DELAY = 1000;
const REVEAL_INTERVAL = 30;

function cleanList(list?: (string | undefined)[]) {
  return (list ?? []).filter((item): item is string => Boolean(item));
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="space-y-2">
      <p className="text-sm font-medium text-muted-foreground">{title}</p>
      {children}
    </div>
  );
}

export function VlmAnalysisResult({
  output,
  animated = false,
  onRevealEnd,
}: VlmAnalysisResultProps) {
  const { t, i18n } = useTranslation();

  // Akış sırasında yarım gelen tür değeri gösterilmez
  const category = i18n.exists(`vlmAnalyses.categories.${output.category}`)
    ? output.category
    : undefined;
  const answer = output.answer ?? '';
  const summary = output.summary ?? '';
  const objects = cleanList(output.objects);
  const colors = cleanList(output.colors);
  const visibleText = output.visibleText ?? '';
  const total = [answer, summary, ...objects, ...colors, visibleText].join('').length;

  const [started, setStarted] = useState(!animated);
  const [revealed, setRevealed] = useState(animated ? 0 : Number.POSITIVE_INFINITY);

  // İlk veri gelince kısa bir süre beklenir
  useEffect(() => {
    if (started || total === 0) return;
    const timer = setTimeout(() => setStarted(true), REVEAL_DELAY);
    return () => clearTimeout(timer);
  }, [started, total]);

  // Gelen metne yetişene kadar her adımda kalan kısmın bir bölümü yazılır
  useEffect(() => {
    if (!started || revealed >= total) return;
    const timer = setTimeout(
      () =>
        setRevealed((value) =>
          Math.min(total, value + Math.max(1, Math.ceil((total - value) / 20))),
        ),
      REVEAL_INTERVAL,
    );
    return () => clearTimeout(timer);
  }, [started, revealed, total]);

  useEffect(() => {
    if (started && total > 0 && revealed >= total) onRevealEnd?.();
  }, [started, revealed, total, onRevealEnd]);

  // Alanlar sırayla, yazılan karakter sayısı kadar gösterilir
  let budget = revealed;
  const take = (value: string) => {
    const part = value.slice(0, Math.max(0, budget));
    budget -= value.length;
    return part;
  };
  const shownAnswer = take(answer);
  const shownSummary = take(summary);
  const shownObjects = objects.map(take).filter(Boolean);
  const shownColors = colors.map(take).filter(Boolean);
  const shownVisibleText = take(visibleText);

  return (
    <div className="space-y-4">
      {started && category && (
        <Section title={t('vlmAnalyses.output.category')}>
          <Badge>{t(`vlmAnalyses.categories.${category}`)}</Badge>
        </Section>
      )}
      {shownAnswer && (
        <Section title={t('vlmAnalyses.output.answer')}>
          <p className="whitespace-pre-wrap font-medium">{shownAnswer}</p>
        </Section>
      )}
      {shownSummary && (
        <Section title={t('vlmAnalyses.output.summary')}>
          <p className="whitespace-pre-wrap">{shownSummary}</p>
        </Section>
      )}
      {shownObjects.length > 0 && (
        <Section title={t('vlmAnalyses.output.objects')}>
          <div className="flex flex-wrap gap-2">
            {shownObjects.map((item, index) => (
              <Badge key={index} variant="secondary">
                {item}
              </Badge>
            ))}
          </div>
        </Section>
      )}
      {shownColors.length > 0 && (
        <Section title={t('vlmAnalyses.output.colors')}>
          <div className="flex flex-wrap gap-2">
            {shownColors.map((item, index) => (
              <Badge key={index} variant="outline">
                {item}
              </Badge>
            ))}
          </div>
        </Section>
      )}
      {shownVisibleText && (
        <Section title={t('vlmAnalyses.output.visibleText')}>
          <p className="whitespace-pre-wrap rounded-md bg-muted p-3 font-mono text-sm">
            {shownVisibleText}
          </p>
        </Section>
      )}
    </div>
  );
}
