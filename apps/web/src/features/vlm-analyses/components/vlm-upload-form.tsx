import { Button } from '#/components/ui/button';
import { Label } from '#/components/ui/label';
import { Textarea } from '#/components/ui/textarea';
import { ScanSearch, Upload, X } from 'lucide-react';
import { useEffect, useRef, useState, type ChangeEvent, type DragEvent } from 'react';

// Backend'deki VLM_IMAGE kuralıyla aynı formatlar
const ACCEPTED_FILE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

interface VlmUploadFormProps {
  onSubmit: (file: File, prompt: string | undefined) => Promise<void>;
  isSubmitting?: boolean;
}

export function VlmUploadForm({ onSubmit, isSubmitting = false }: VlmUploadFormProps) {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [prompt, setPrompt] = useState('');
  const [isDragActive, setIsDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Önizleme URL'ini temizle
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleFile = (selected: File) => {
    if (!ACCEPTED_FILE_TYPES.includes(selected.type)) return;
    setFile(selected);
    setPreviewUrl(URL.createObjectURL(selected));
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragActive(false);
    const dropped = e.dataTransfer.files?.[0];
    if (dropped) handleFile(dropped);
  };

  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (selected) handleFile(selected);
    e.target.value = '';
  };

  const removeFile = () => {
    setFile(null);
    setPreviewUrl(null);
  };

  const handleSubmit = async () => {
    if (!file) return;
    await onSubmit(file, prompt.trim() || undefined);
  };

  return (
    <div className="space-y-4">
      {!file ? (
        <div
          onClick={() => fileInputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragActive(true);
          }}
          onDragLeave={() => setIsDragActive(false)}
          onDrop={handleDrop}
          className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${
            isDragActive
              ? 'border-primary bg-primary/5'
              : 'border-muted-foreground/25 hover:border-primary/50'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            className="hidden"
            accept={ACCEPTED_FILE_TYPES.join(',')}
            onChange={handleInputChange}
          />
          <Upload className="w-10 h-10 mx-auto text-muted-foreground mb-3" />
          <p className="text-sm font-medium">Fotoğrafı sürükleyip bırakın</p>
          <p className="text-xs text-muted-foreground mt-1">
            veya seçmek için tıklayın (JPEG, PNG, WEBP, GIF · en fazla 10MB)
          </p>
        </div>
      ) : (
        <div className="relative border rounded-lg p-2">
          {previewUrl && (
            <img
              src={previewUrl}
              alt="Önizleme"
              className="max-h-80 mx-auto rounded-md object-contain"
            />
          )}
          <Button
            variant="ghost"
            size="icon"
            className="absolute top-2 right-2"
            onClick={removeFile}
            disabled={isSubmitting}
          >
            <X className="w-4 h-4" />
          </Button>
        </div>
      )}

      <div className="space-y-2">
        <Label htmlFor="vlm-prompt">Soru (isteğe bağlı)</Label>
        <Textarea
          id="vlm-prompt"
          placeholder="Boş bırakılırsa fotoğraf detaylı şekilde analiz edilir"
          value={prompt}
          maxLength={2000}
          onChange={(e) => setPrompt(e.target.value)}
          disabled={isSubmitting}
        />
      </div>

      <Button onClick={handleSubmit} disabled={!file || isSubmitting}>
        {isSubmitting ? (
          <>
            <div className="w-4 h-4 mr-2 animate-spin rounded-full border-2 border-background border-t-transparent" />
            Analiz ediliyor...
          </>
        ) : (
          <>
            <ScanSearch className="w-4 h-4 mr-2" />
            Analiz Et
          </>
        )}
      </Button>
    </div>
  );
}
