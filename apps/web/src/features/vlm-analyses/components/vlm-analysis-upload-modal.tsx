import { Button } from '#/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '#/components/ui/dialog';
import { Label } from '#/components/ui/label';
import { Textarea } from '#/components/ui/textarea';
import { FileImage, RotateCw, ScanSearch, Upload, X } from 'lucide-react';
import { type ChangeEvent, type DragEvent, useCallback, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import type { VlmAnalysisOutput } from '../types';
import { VlmAnalysisResult } from './vlm-analysis-result';

interface VlmAnalysisUploadModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpload: (file: File, prompt: string | undefined) => Promise<void>;
  isUploading?: boolean;
  canRetry?: boolean;
  streamOutput?: Partial<VlmAnalysisOutput>;
  onRevealEnd?: () => void;
}

function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

// Backend'deki VLM_IMAGE kuralıyla aynı formatlar
const ACCEPTED_FILE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

export function VlmAnalysisUploadModal({
  open,
  onOpenChange,
  onUpload,
  isUploading = false,
  canRetry = false,
  streamOutput,
  onRevealEnd,
}: VlmAnalysisUploadModalProps) {
  const { t } = useTranslation();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [prompt, setPrompt] = useState('');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isDragActive, setIsDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback(
    (file: File) => {
      if (ACCEPTED_FILE_TYPES.includes(file.type)) {
        setSelectedFile(file);
        setPreviewUrl(URL.createObjectURL(file));
      } else {
        toast.error(t('vlmAnalyses.invalidFile'));
      }
    },
    [t],
  );

  const handleDragEnter = useCallback((e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(true);
  }, []);

  const handleDragLeave = useCallback((e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);
  }, []);

  const handleDragOver = useCallback((e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const handleDrop = useCallback(
    (e: DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragActive(false);

      const files = e.dataTransfer.files;
      if (files && files.length > 0) {
        handleFile(files[0]);
      }
    },
    [handleFile],
  );

  const handleFileInputChange = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => {
      const files = e.target.files;
      if (files && files.length > 0) {
        handleFile(files[0]);
      }
    },
    [handleFile],
  );

  const handleClick = () => {
    fileInputRef.current?.click();
  };

  const handleSubmit = async () => {
    if (!selectedFile) return;

    // Modal, sonuç ekrana tamamen yazılıp detay sayfasına geçilene kadar açık kalır
    await onUpload(selectedFile, prompt.trim() || undefined);
  };

  const handleClose = () => {
    // Analiz sürerken modal kapatılamaz
    if (isUploading) return;

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setSelectedFile(null);
    setPreviewUrl(null);
    setPrompt('');
    onOpenChange(false);
  };

  const removeFile = () => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setSelectedFile(null);
    setPreviewUrl(null);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>{t('vlmAnalyses.newAnalysis')}</DialogTitle>
          <DialogDescription>{t('vlmAnalyses.upload.description')}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* File Dropzone */}
          {!selectedFile ? (
            <div
              onClick={handleClick}
              onDragEnter={handleDragEnter}
              onDragLeave={handleDragLeave}
              onDragOver={handleDragOver}
              onDrop={handleDrop}
              className={`
                border-2 border-dashed rounded-lg p-8 text-center cursor-pointer
                transition-colors duration-200
                ${
                  isDragActive
                    ? 'border-primary bg-primary/5'
                    : 'border-muted-foreground/25 hover:border-primary/50'
                }
              `}
            >
              <input
                ref={fileInputRef}
                type="file"
                className="hidden"
                accept={ACCEPTED_FILE_TYPES.join(',')}
                onChange={handleFileInputChange}
              />
              <Upload className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
              {isDragActive ? (
                <p className="text-primary font-medium">{t('vlmAnalyses.upload.dropHere')}</p>
              ) : (
                <>
                  <p className="text-sm font-medium">{t('vlmAnalyses.upload.dragDrop')}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {t('vlmAnalyses.upload.clickToSelect')}
                  </p>
                </>
              )}
            </div>
          ) : (
            <div className="border rounded-lg p-4">
              <div className="flex items-start gap-4">
                {/* Preview */}
                <div className="flex-shrink-0">
                  {previewUrl ? (
                    <img
                      src={previewUrl}
                      alt={t('vlmAnalyses.upload.preview')}
                      className="w-20 h-20 object-cover rounded-lg"
                    />
                  ) : (
                    <div className="w-20 h-20 bg-muted rounded-lg flex items-center justify-center">
                      <FileImage className="w-8 h-8 text-green-500" />
                    </div>
                  )}
                </div>

                {/* File info */}
                <div className="flex-1 min-w-0">
                  <p className="font-medium truncate" title={selectedFile.name}>
                    {selectedFile.name}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {formatFileSize(selectedFile.size)}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {selectedFile.type || t('vlmAnalyses.upload.unknownType')}
                  </p>
                </div>

                {/* Remove button */}
                <Button
                  variant="ghost"
                  size="icon"
                  className="flex-shrink-0"
                  onClick={removeFile}
                  disabled={isUploading}
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            </div>
          )}

          {/* Prompt */}
          <div className="space-y-2">
            <Label htmlFor="vlm-prompt">{t('vlmAnalyses.upload.promptLabel')}</Label>
            <Textarea
              id="vlm-prompt"
              placeholder={t('vlmAnalyses.upload.promptPlaceholder')}
              value={prompt}
              maxLength={2000}
              onChange={(e) => setPrompt(e.target.value)}
              disabled={isUploading}
            />
          </div>

          {/* Analiz sonucu (akış) */}
          {streamOutput && (
            <div className="space-y-2">
              <Label>{t('vlmAnalyses.upload.result')}</Label>
              <div className="max-h-72 overflow-y-auto rounded-lg border p-3 text-sm">
                <VlmAnalysisResult output={streamOutput} animated onRevealEnd={onRevealEnd} />
              </div>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={handleClose} disabled={isUploading}>
            {t('vlmAnalyses.upload.cancel')}
          </Button>
          <Button onClick={handleSubmit} disabled={!selectedFile || isUploading}>
            {isUploading ? (
              <>
                <div className="w-4 h-4 mr-2 animate-spin rounded-full border-2 border-background border-t-transparent" />
                {t('vlmAnalyses.upload.analyzing')}
              </>
            ) : canRetry ? (
              <>
                <RotateCw className="w-4 h-4 mr-2" />
                {t('vlmAnalyses.retry')}
              </>
            ) : (
              <>
                <ScanSearch className="w-4 h-4 mr-2" />
                {t('vlmAnalyses.upload.analyze')}
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
