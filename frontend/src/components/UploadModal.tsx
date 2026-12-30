import { useRef, useState, type DragEvent } from 'react';
import { CheckCircle2, Copy, Download, FileUp, Loader2, RefreshCw } from 'lucide-react';
import { ModalShell } from './ModalShell';
import { DuplixApiError, downloadFile, uploadFile } from '../services/api';
import type { FileResponse, UploadResult } from '../types/duplix';
import { formatBytes, formatTimestamp } from '../utils/format';

interface UploadModalProps {
  onClose: () => void;
  onUploaded: (file: FileResponse) => void;
}

export function UploadModal({ onClose, onUploaded }: UploadModalProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<UploadResult | null>(null);
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const handleUpload = async (fileToUpload: File) => {
    setSelectedFile(fileToUpload);
    setSubmitting(true);
    setError(null);
    setResult(null);
    try {
      const uploadResult = await uploadFile(fileToUpload);
      setResult(uploadResult);
      onUploaded(uploadResult.file);
    } catch (err) {
      if (err instanceof DuplixApiError) {
        setError(`HTTP ${err.status}: ${err.message}`);
      } else {
        setError('Upload failed. Ensure the Duplix backend is reachable.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) {
      void handleUpload(file);
    }
  };

  const handleCopyHash = async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.file.sha256);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleDownload = async () => {
    if (!result) return;
    setDownloading(true);
    try {
      await downloadFile(result.file);
    } catch (err) {
      setError(err instanceof DuplixApiError ? err.message : 'Download failed.');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <ModalShell
      title="Upload File"
      onClose={onClose}
    >
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        className={`rounded-2xl border border-dashed p-8 text-center transition-colors ${
          dragging ? 'border-white bg-white/10' : 'border-white/25 bg-white/[0.03]'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) {
              void handleUpload(file);
            }
            e.target.value = '';
          }}
        />
        <FileUp className="mx-auto mb-3 text-white/80" size={28} />
        <p className="text-sm sm:text-base text-white">
          Drop any file here, or select one from your device
        </p>
        <button
          type="button"
          disabled={submitting}
          onClick={() => inputRef.current?.click()}
          className="mt-5 inline-flex items-center gap-2 bg-white text-black rounded-full font-medium px-6 py-2.5 text-sm hover:bg-gray-200 transition-colors disabled:opacity-50 cursor-pointer"
        >
          {submitting ? <Loader2 size={16} className="animate-spin" /> : <FileUp size={16} />}
          <span>{submitting ? 'Hashing & Uploading...' : 'Choose File'}</span>
        </button>
      </div>

      {error ? (
        <div className="mt-5 rounded-2xl border border-white/15 bg-red-950/50 px-5 py-4 text-sm text-red-200">
          {error}
        </div>
      ) : null}

      {result ? (
        <div className="mt-6 rounded-2xl border border-white/15 bg-white/[0.04] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm text-white font-medium">
              <CheckCircle2 size={18} className="text-white" />
              <span>
                {result.file.duplicate
                  ? 'Duplicate content detected — existing record returned'
                  : 'New content stored successfully'}
              </span>
            </div>
            <span className="text-xs font-mono text-gray-300 tabular-nums">
              HTTP {result.httpStatus} · X-Duplicate: {result.duplicateHeader ?? String(result.file.duplicate)}
            </span>
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-sm">
            <div>
              <dt className="text-xs text-gray-400">Record ID</dt>
              <dd className="font-mono tabular-nums text-white">#{result.file.id}</dd>
            </div>
            <div>
              <dt className="text-xs text-gray-400">Retained Filename</dt>
              <dd className="text-white truncate" title={result.file.filename}>
                {result.file.filename}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-gray-400">Size</dt>
              <dd className="text-white tabular-nums">
                {formatBytes(result.file.sizeBytes)} ({result.file.sizeBytes.toLocaleString()} bytes)
              </dd>
            </div>
            <div>
              <dt className="text-xs text-gray-400">Created</dt>
              <dd className="text-white tabular-nums">{formatTimestamp(result.file.createdAt)}</dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-xs text-gray-400 mb-1">SHA-256 Digest</dt>
              <dd className="flex items-center gap-2">
                <code className="flex-1 text-xs font-mono text-gray-200 break-all bg-black/40 rounded-lg px-3 py-2 border border-white/10">
                  {result.file.sha256}
                </code>
                <button
                  type="button"
                  onClick={() => void handleCopyHash()}
                  className="rounded-full liquid-glass px-3 py-2 text-xs text-white inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <Copy size={14} />
                  <span>{copied ? 'Copied' : 'Copy'}</span>
                </button>
              </dd>
            </div>
          </dl>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => void handleDownload()}
              disabled={downloading}
              className="inline-flex items-center gap-2 bg-white text-black rounded-full font-medium px-5 py-2 text-sm hover:bg-gray-200 transition-colors cursor-pointer disabled:opacity-50"
            >
              <Download size={15} />
              <span>{downloading ? 'Downloading...' : 'Download Content'}</span>
            </button>

            {selectedFile ? (
              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleUpload(selectedFile)}
                className="inline-flex items-center gap-2 rounded-full liquid-glass px-5 py-2 text-sm text-white hover:text-gray-200 transition-colors cursor-pointer disabled:opacity-50"
              >
                <RefreshCw size={15} />
                <span>Re-upload to Verify Deduplication</span>
              </button>
            ) : null}
          </div>
        </div>
      ) : null}
    </ModalShell>
  );
}
