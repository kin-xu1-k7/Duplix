import { useCallback, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Download, Eye, Loader2, Upload } from 'lucide-react';
import { ModalShell } from './ModalShell';
import { DuplixApiError, downloadFile, listFiles } from '../services/api';
import type { FileResponse, PageResponse } from '../types/duplix';
import { formatBytes, formatTimestamp, shortDigest } from '../utils/format';

interface VaultModalProps {
  onClose: () => void;
  onSelectFile: (file: FileResponse) => void;
  onInspectFile: (file: FileResponse) => void;
  onOpenUpload: () => void;
  refreshToken: number;
}

const PAGE_SIZES = [10, 20, 50, 100];

export function VaultModal({
  onClose,
  onSelectFile,
  onInspectFile,
  onOpenUpload,
  refreshToken,
}: VaultModalProps) {
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(20);
  const [data, setData] = useState<PageResponse<FileResponse> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<number | null>(null);

  const fetchPage = useCallback(async (targetPage: number, targetSize: number) => {
    setLoading(true);
    setError(null);
    try {
      const response = await listFiles(targetPage, targetSize);
      setData(response);
    } catch (err) {
      setError(
        err instanceof DuplixApiError
          ? `HTTP ${err.status}: ${err.message}`
          : 'Could not load stored file records.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchPage(page, size);
  }, [fetchPage, page, size, refreshToken]);

  const handleDownload = async (file: FileResponse) => {
    setDownloadingId(file.id);
    try {
      await downloadFile(file);
    } catch (err) {
      setError(err instanceof DuplixApiError ? err.message : 'Download failed.');
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <ModalShell
      title="Stored Vault"
      onClose={onClose}
      maxWidthClass="max-w-4xl"
    >
      <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
        <div className="text-xs sm:text-sm text-gray-400 tabular-nums">
          {data
            ? `${data.totalElements} stored ${data.totalElements === 1 ? 'object' : 'objects'} · Page ${data.totalPages === 0 ? 0 : data.number + 1} of ${data.totalPages}`
            : 'Loading metadata...'}
        </div>

        <div className="flex items-center gap-3">
          <label className="text-xs text-gray-400 flex items-center gap-2">
            <span>Page size</span>
            <select
              value={size}
              onChange={(e) => {
                setSize(Number(e.target.value));
                setPage(0);
              }}
              className="bg-black/70 border border-white/20 rounded-full px-3 py-1.5 text-xs text-white focus:outline-none focus:border-white/50"
            >
              {PAGE_SIZES.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            onClick={onOpenUpload}
            className="inline-flex items-center gap-1.5 bg-white text-black rounded-full font-medium px-4 py-1.5 text-xs hover:bg-gray-200 transition-colors cursor-pointer"
          >
            <Upload size={13} />
            <span>Upload</span>
          </button>
        </div>
      </div>

      {error ? (
        <div className="rounded-2xl border border-white/15 bg-red-950/50 px-5 py-4 text-sm text-red-200 mb-4">
          {error}
        </div>
      ) : null}

      {loading ? (
        <div className="py-16 flex flex-col items-center justify-center text-gray-400 gap-3">
          <Loader2 size={24} className="animate-spin text-white" />
          <span className="text-sm">Fetching stored records...</span>
        </div>
      ) : !data || data.empty ? (
        <div className="py-16 text-center rounded-2xl border border-white/10 bg-white/[0.02]">
          <p className="text-white text-base">No files stored yet</p>
          <button
            type="button"
            onClick={onOpenUpload}
            className="mt-5 inline-flex items-center gap-2 bg-white text-black rounded-full font-medium px-6 py-2.5 text-sm hover:bg-gray-200 transition-colors cursor-pointer"
          >
            <Upload size={15} />
            <span>Upload First File</span>
          </button>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/10 text-xs text-gray-400 font-normal">
                <th className="py-3 pr-4 font-normal">ID</th>
                <th className="py-3 pr-4 font-normal">Filename</th>
                <th className="py-3 pr-4 font-normal">SHA-256</th>
                <th className="py-3 pr-4 font-normal">Size</th>
                <th className="py-3 pr-4 font-normal hidden md:table-cell">Created</th>
                <th className="py-3 text-right font-normal">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10 text-sm">
              {data.content.map((file) => (
                <tr key={file.id} className="hover:bg-white/[0.03] transition-colors">
                  <td className="py-3 pr-4 font-mono text-gray-300 tabular-nums whitespace-nowrap">
                    #{file.id}
                  </td>
                  <td className="py-3 pr-4 max-w-[200px]">
                    <button
                      type="button"
                      onClick={() => {
                        onSelectFile(file);
                        onClose();
                      }}
                      className="text-white hover:underline truncate block max-w-full cursor-pointer text-left"
                      title={`Focus ${file.filename} on hero`}
                    >
                      {file.filename}
                    </button>
                    <span className="text-xs text-gray-500 block truncate">{file.mediaType}</span>
                  </td>
                  <td className="py-3 pr-4 font-mono text-xs text-gray-300 whitespace-nowrap">
                    {shortDigest(file.sha256, 8, 6)}
                  </td>
                  <td className="py-3 pr-4 text-gray-200 tabular-nums whitespace-nowrap">
                    {formatBytes(file.sizeBytes)}
                  </td>
                  <td className="py-3 pr-4 text-xs text-gray-400 tabular-nums whitespace-nowrap hidden md:table-cell">
                    {formatTimestamp(file.createdAt)}
                  </td>
                  <td className="py-3 text-right whitespace-nowrap">

                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onInspectFile(file)}
                          className="w-8 h-8 rounded-full liquid-glass inline-flex items-center justify-center text-white hover:text-gray-200 cursor-pointer"
                          aria-label={`Inspect ${file.filename}`}
                          title="Inspect metadata"
                        >
                          <Eye size={14} />
                        </button>
                        <button
                          type="button"
                          disabled={downloadingId === file.id}
                          onClick={() => void handleDownload(file)}
                          className="w-8 h-8 rounded-full liquid-glass inline-flex items-center justify-center text-white hover:text-gray-200 cursor-pointer disabled:opacity-50"
                          aria-label={`Download ${file.filename}`}
                          title="Download content"
                        >
                          {downloadingId === file.id ? (
                            <Loader2 size={14} className="animate-spin" />
                          ) : (
                            <Download size={14} />
                          )}
                        </button>

                      </div>

                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {data && data.totalPages > 1 ? (
        <div className="mt-6 pt-4 border-t border-white/10 flex items-center justify-between gap-4">
          <button
            type="button"
            disabled={data.first || loading}
            onClick={() => setPage((p) => Math.max(0, p - 1))}
            className="inline-flex items-center gap-1.5 rounded-full liquid-glass px-4 py-2 text-xs text-white disabled:opacity-40 cursor-pointer"
          >
            <ChevronLeft size={14} />
            <span>Previous</span>
          </button>
          <span className="text-xs text-gray-400 tabular-nums">
            Page {data.number + 1} of {data.totalPages}
          </span>
          <button
            type="button"
            disabled={data.last || loading}
            onClick={() => setPage((p) => p + 1)}
            className="inline-flex items-center gap-1.5 rounded-full liquid-glass px-4 py-2 text-xs text-white disabled:opacity-40 cursor-pointer"
          >
            <span>Next</span>
            <ChevronRight size={14} />
          </button>
        </div>
      ) : null}
    </ModalShell>
  );
}
