import { useState, type FormEvent } from 'react';
import { Download, Eye, Loader2, Search } from 'lucide-react';
import { ModalShell } from './ModalShell';
import { DuplixApiError, downloadFile, getFileById } from '../services/api';
import type { FileResponse } from '../types/duplix';
import { formatBytes, formatTimestamp } from '../utils/format';

interface LookupModalProps {
  onClose: () => void;
  onSelectFile: (file: FileResponse) => void;
  onInspectFile: (file: FileResponse) => void;
}

export function LookupModal({ onClose, onSelectFile, onInspectFile }: LookupModalProps) {
  const [idInput, setIdInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<FileResponse | null>(null);
  const [downloading, setDownloading] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const trimmed = idInput.trim();
    if (!/^\d+$/.test(trimmed) || Number(trimmed) <= 0) {
      setError('Enter a positive numeric record ID (e.g. 1).');
      setResult(null);
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const record = await getFileById(Number(trimmed));
      setResult(record);
    } catch (err) {
      setError(
        err instanceof DuplixApiError
          ? `HTTP ${err.status}: ${err.message}`
          : 'Lookup failed. Check server availability.',
      );
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async () => {
    if (!result) return;
    setDownloading(true);
    try {
      await downloadFile(result);
    } catch (err) {
      setError(err instanceof DuplixApiError ? err.message : 'Download failed.');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <ModalShell
      title="Find by ID"
      subtitle="Enter a file's record ID to retrieve its metadata."
      onClose={onClose}
      maxWidthClass="max-w-xl"
    >
      <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          placeholder="Enter file ID"
          value={idInput}
          onChange={(e) => setIdInput(e.target.value.replace(/\D/g, ''))}
          className="flex-1 rounded-full bg-white/[0.06] border border-white/20 px-5 py-2.5 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:border-white/60"
        />
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 bg-white text-black rounded-full font-medium px-6 py-2.5 text-sm hover:bg-gray-200 transition-colors cursor-pointer disabled:opacity-50"
        >
          {loading ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />}
          <span>Find File</span>
        </button>
      </form>

      {error ? (
        <div className="mt-5 rounded-2xl border border-white/15 bg-red-950/50 px-5 py-4 text-sm text-red-200">
          {error}
        </div>
      ) : null}

      {result ? (
        <div className="mt-6 rounded-2xl border border-white/15 bg-white/[0.04] p-5 space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xs font-mono text-gray-400 tabular-nums">Record #{result.id}</p>
              <h3 className="text-lg text-white font-medium truncate">{result.filename}</h3>
              <p className="text-xs text-gray-400 mt-0.5">
                {result.mediaType} · {formatBytes(result.sizeBytes)} · {formatTimestamp(result.createdAt)}
              </p>
            </div>
          </div>
          <code className="block text-xs font-mono text-gray-200 break-all bg-black/40 rounded-lg px-3 py-2 border border-white/10">
            {result.sha256}
          </code>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => void handleDownload()}
              disabled={downloading}
              className="inline-flex items-center gap-2 bg-white text-black rounded-full font-medium px-5 py-2 text-sm hover:bg-gray-200 transition-colors cursor-pointer disabled:opacity-50"
            >
              <Download size={15} />
              <span>{downloading ? 'Downloading...' : 'Download'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onSelectFile(result);
                onClose();
              }}
              className="inline-flex items-center gap-2 rounded-full liquid-glass px-5 py-2 text-sm text-white hover:text-gray-200 cursor-pointer"
            >
              <span>Show on Hero</span>
            </button>
            <button
              type="button"
              onClick={() => onInspectFile(result)}
              className="inline-flex items-center gap-2 rounded-full liquid-glass px-5 py-2 text-sm text-white hover:text-gray-200 cursor-pointer"
            >
              <Eye size={15} />
              <span>Inspect</span>
            </button>

          </div>
        </div>
      ) : null}
    </ModalShell>
  );
}
