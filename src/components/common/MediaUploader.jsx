import { useState } from 'react';
import { Upload, Trash2, Loader2 } from 'lucide-react';
import { getPublicStorageUrl, uploadImageAsset } from '../../services/storageService.js';
import { getReadableErrorMessage } from '../../lib/errors.js';

export function MediaUploader({
  bucket,
  folder = 'uploads',
  currentPath,
  onUploaded,
  onClear,
  disabled = false,
  label = 'Upload Image'
}) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState(null);

  const previewUrl = currentPath ? getPublicStorageUrl(bucket, currentPath) : null;

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setError(null);
    setUploading(true);
    try {
      const result = await uploadImageAsset({ bucket, folder, file });
      onUploaded(result);
    } catch (err) {
      setError(getReadableErrorMessage(err, 'Image upload failed.'));
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-3">
        {previewUrl && (
          <div className="relative h-16 w-16 overflow-hidden rounded-xl border border-line bg-sand-50">
            <img src={previewUrl} alt="Uploaded preview" className="h-full w-full object-contain" />
          </div>
        )}
        <label
          className={`inline-flex cursor-pointer items-center gap-2 rounded-xl border border-line bg-white px-3.5 py-2 text-xs font-bold text-ink hover:bg-sand-50 ${
            disabled || uploading ? 'pointer-events-none opacity-50' : ''
          }`}
        >
          {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
          <span>{uploading ? 'Uploading...' : label}</span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif"
            onChange={handleFileChange}
            disabled={disabled || uploading}
            className="sr-only"
          />
        </label>
        {currentPath && onClear && (
          <button
            type="button"
            onClick={onClear}
            disabled={disabled || uploading}
            className="inline-flex items-center gap-1 rounded-xl border border-line px-3 py-2 text-xs font-semibold text-danger hover:bg-danger-soft"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Remove
          </button>
        )}
      </div>
      {currentPath && (
        <p className="truncate text-[11px] text-stone-500">
          {bucket}/{currentPath}
        </p>
      )}
      {error && (
        <p role="alert" className="text-xs font-medium text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
