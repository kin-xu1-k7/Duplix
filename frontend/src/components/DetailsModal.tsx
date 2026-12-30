import { useState } from 'react';
import { Copy, Download, Loader2 } from 'lucide-react';
import { ModalShell } from './ModalShell';
import { DuplixApiError, downloadFile, getDownloadUrl } from '../services/api';
import type { FileResponse } from '../types/duplix';
import { formatBytes, formatTimestamp } from '../utils/format';

interface DetailsModalProps {
  file: FileResponse;
  onClose: () => void;
}

export function DetailsModal({ file, onClose }: DetailsModalProps) {
  const [copiedHash, setCopiedHash] = useState(false);
  const [copiedCurl, setCopiedCurl] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const downloadPath = getDownloadUrl(file.id);
  const curlCommand = `curl -OJ ${window.location.origin}${downloadPath}`;

  const copyText = async (value: string, setter: (v: boolean) => void) => {
    try {
      await navigator.clipboard.writeText(value);
      setter(true);
      setTimeout(() => setter(false), 1800);
    } catch {
      setter(false);
    }
  };

  const handleDownload = async () => {
    setDownloading(true);
    setError(null);
    try {
      await downloadFile(file);
    } catch (err) {
      setError(err instanceof DuplixApiError ? err.message : 'Download failed.');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <ModalShell
      title={file.filename}
      subtitle={`Metadata record #${file.id} from GET /api/v1/files/${file.id}`}
      onClose={onClose}
    >
      <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4 text-sm">
        <div>
          <dt className="text-xs text-gray-400">Record ID</dt>
          <dd className="mt-1 font-mono tabular-nums text-white">#{file.id}</dd>
        </div>
        <div>
          <dt className="text-xs text-gray-400">Media Type</dt>
          <dd className="mt-1 text-white">{file.mediaType}</dd>
        </div>
        <div>
          <dt className="text-xs text-gray-400">Byte Size</dt>
          <dd className="mt-1 text-white tabular-nums">
            {formatBytes(file.sizeBytes)} ({file.sizeBytes.toLocaleString()} bytes)
          </dd>
        </div>
        <div>
          <dt className="text-xs text-gray-400">Created At</dt>
          <dd className="mt-1 text-white tabular-nums">{formatTimestamp(file.createdAt)}</dd>
        </div>
        <div className="sm:col-span-2">
          <dt className="text-xs text-gray-400">Content-Addressed Storage Path</dt>
          <dd className="mt-1 font-mono text-xs text-gray-300 break-all">
            {file.sha256.slice(0, 2)}/{file.sha256}.blob
          </dd>
        </div>
        <div className="sm:col-span-2">
          <dt className="text-xs text-gray-400 mb-1">SHA-256 Digest</dt>
          <dd className="flex items-center gap-2">
            <code className="flex-1 text-xs font-mono text-gray-200 break-all bg-black/50 rounded-lg px-3 py-2 border border-white/10">
              {file.sha256}
            </code>
            <button
              type="button"
              onClick={() => void copyText(file.sha256, setCopiedHash)}
              className="rounded-full liquid-glass px-3 py-2 text-xs text-white inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              <Copy size={13} />
              <span>{copiedHash ? 'Copied' : 'Copy'}</span>
            </button>
          </dd>
        </div>
        <div className="sm:col-span-2">
          <dt className="text-xs text-gray-400 mb-1">Download via curl</dt>
          <dd className="flex items-center gap-2">
            <code className="flex-1 text-xs font-mono text-gray-300 break-all bg-black/50 rounded-lg px-3 py-2 border border-white/10">
              {curlCommand}
            </code>
            <button
              type="button"
              onClick={() => void copyText(curlCommand, setCopiedCurl)}
              className="rounded-full liquid-glass px-3 py-2 text-xs text-white inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              <Copy size={13} />
              <span>{copiedCurl ? 'Copied' : 'Copy'}</span>
            </button>
          </dd>
        </div>
      </dl>

      {error ? (
        <div className="mt-5 rounded-2xl border border-white/15 bg-red-950/50 px-5 py-3 text-sm text-red-200">
          {error}
        </div>
      ) : null}

      <div className="mt-6 pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={downloading}
            onClick={() => void handleDownload()}
            className="inline-flex items-center gap-2 bg-white text-black rounded-full font-medium px-6 py-2.5 text-sm hover:bg-gray-200 transition-colors cursor-pointer disabled:opacity-50"
          >
            {downloading ? <Loader2 size={15} className="animate-spin" /> : <Download size={15} />}
            <span>{downloading ? 'Downloading...' : 'Download File'}</span>
          </button>
          <a
            href={downloadPath}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-full liquid-glass px-5 py-2.5 text-sm text-white hover:text-gray-200"
          >
            <span>Open Content URL</span>
          </a>
        </div>

      </div>
    </ModalShell>
  );
}
