import { useCallback, useEffect, useState } from 'react';
import {
  Database,
  Download,
  HardDrive,
  Layers,
  Loader2,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { Navbar } from './components/Navbar';
import { UploadModal } from './components/UploadModal';
import { VaultModal } from './components/VaultModal';
import { LookupModal } from './components/LookupModal';
import { DetailsModal } from './components/DetailsModal';
import { InfoModal } from './components/InfoModal';
import { DuplixApiError, downloadFile, listFiles } from './services/api';
import type { ActiveModal, FileResponse } from './types/duplix';
import { formatBytes, formatTimestamp, shortDigest } from './utils/format';

const HERO_VIDEO_URL =
  'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260406_094145_4a271a6c-3869-4f1c-8aa7-aeb0cb227994.mp4';

export function App() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  const [inspectedFile, setInspectedFile] = useState<FileResponse | null>(null);
  const [files, setFiles] = useState<FileResponse[]>([]);
  const [totalElements, setTotalElements] = useState(0);
  const [activeIndex, setActiveIndex] = useState<number>(-1); // -1 = overview hero
  const [refreshToken, setRefreshToken] = useState(0);
  const [downloading, setDownloading] = useState(false);
  const [toastError, setToastError] = useState<string | null>(null);

  const loadRecentFiles = useCallback(async () => {
    try {
      const page = await listFiles(0, 20);
      setFiles(page.content);
      setTotalElements(page.totalElements);
    } catch {
      // Keep hero interactive even before first successful poll.
    }
  }, []);

  useEffect(() => {
    void loadRecentFiles();
  }, [loadRecentFiles, refreshToken]);

  const activeFile = activeIndex >= 0 && activeIndex < files.length ? files[activeIndex] : null;

  const handleUploaded = (file: FileResponse) => {
    setRefreshToken((n) => n + 1);
    setFiles((prev) => {
      const existingIdx = prev.findIndex((item) => item.id === file.id);
      if (existingIdx >= 0) {
        setActiveIndex(existingIdx);
        return prev;
      }
      setActiveIndex(0);
      return [file, ...prev];
    });
  };

  const handleSelectFile = (file: FileResponse) => {
    setFiles((prev) => {
      const idx = prev.findIndex((item) => item.id === file.id);
      if (idx >= 0) {
        setActiveIndex(idx);
        return prev;
      }
      setActiveIndex(0);
      return [file, ...prev];
    });
  };

  const handleInspectFile = (file: FileResponse) => {
    setInspectedFile(file);
    setActiveModal('details');
  };

  const handlePrimaryDownload = async () => {
    if (!activeFile) return;
    setDownloading(true);
    setToastError(null);
    try {
      await downloadFile(activeFile);
    } catch (err) {
      setToastError(err instanceof DuplixApiError ? err.message : 'Download failed.');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-black text-white flex flex-col">
      {/* Fixed background looping video */}
      <video
        className="fixed inset-0 h-full w-full object-cover z-0"
        src={HERO_VIDEO_URL}
        autoPlay
        loop
        muted
        playsInline
        aria-hidden="true"
      />

      {/* Bottom blur overlay ONLY (no darkening gradient) */}
      <div
        className="fixed inset-0 pointer-events-none z-[1] backdrop-blur-xl bottom-blur-mask"
        aria-hidden="true"
      />

      {/* Navbar */}
      <Navbar
        mobileMenuOpen={mobileMenuOpen}
        onToggleMobileMenu={() => setMobileMenuOpen((open) => !open)}
        onOpenModal={(modal) => setActiveModal(modal)}
        onResetHero={() => {
          setActiveIndex(-1);
          setActiveModal(null);
          setMobileMenuOpen(false);
        }}
      />

      {/* Hero Content */}
      <main className="flex-1 flex flex-col justify-end px-4 sm:px-6 md:px-12 pb-8 md:pb-16 relative z-10 min-h-0">
        {toastError ? (
          <div className="mb-4 max-w-md rounded-2xl border border-white/15 bg-red-950/70 backdrop-blur-md px-4 py-2.5 text-xs text-red-100">
            {toastError}
          </div>
        ) : null}

        <div className="flex flex-col md:flex-row items-start md:items-end justify-between gap-8">
          <div className="flex-1 min-w-0 max-w-3xl">
            {/* Metadata Row */}
            <div
              className="animate-blur-fade-up flex flex-wrap items-center gap-3 sm:gap-6 mb-6 md:mb-8 text-xs sm:text-sm text-white"
              style={{ animationDelay: '300ms' }}
            >
              {activeFile ? (
                <>
                  <span className="inline-flex items-center gap-1.5 font-medium tabular-nums">
                    <ShieldCheck size={16} className="sm:w-5 sm:h-5 shrink-0" />
                    <span>
                      ID #{activeFile.id} · {shortDigest(activeFile.sha256, 8, 6)}
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 tabular-nums">
                    <HardDrive size={16} className="shrink-0" />
                    <span>{formatBytes(activeFile.sizeBytes)}</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 tabular-nums">
                    <Database size={16} className="shrink-0" />
                    <span>{formatTimestamp(activeFile.createdAt)}</span>
                  </span>
                </>
              ) : (
                <>
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <ShieldCheck size={16} className="sm:w-5 sm:h-5 shrink-0" />
                    <span>SHA-256 Deduplication</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Layers size={16} className="shrink-0" />
                    <span>Streaming Uploads</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 tabular-nums">
                    <Database size={16} className="shrink-0" />
                    <span>
                      {totalElements} {totalElements === 1 ? 'File' : 'Files'} Stored
                    </span>
                  </span>
                </>
              )}
            </div>

            {/* Title */}
            <h1
              className="animate-blur-fade-up text-3xl sm:text-5xl md:text-6xl lg:text-7xl font-normal tracking-[-0.04em] mb-4 md:mb-6 text-white leading-[1.05] break-words"
              style={{ animationDelay: '400ms' }}
            >
              {activeFile ? (
                activeFile.filename
              ) : (
                <>
                  Store Once.
                  <br />
                  Never Twice.
                </>
              )}
            </h1>

            {/* Description */}
            <p
              className="animate-blur-fade-up text-base sm:text-lg md:text-xl text-gray-400 mb-6 md:mb-12 max-w-2xl leading-relaxed"
              style={{ animationDelay: '500ms' }}
            >
              {activeFile
                ? `${activeFile.mediaType} stored once under its SHA-256 content address. Slide ${activeIndex + 1} of ${files.length} recent records.`
                : 'Store files intelligently. Duplix detects identical content using SHA-256 and keeps only one copy.'}
            </p>

            {/* Primary CTA Row */}
            <div className="flex flex-wrap items-center gap-3 sm:gap-4">
              {activeFile ? (
                <>
                  <button
                    type="button"
                    disabled={downloading}
                    onClick={() => void handlePrimaryDownload()}
                    className="animate-blur-fade-up inline-flex items-center gap-2 bg-white text-black rounded-full font-medium px-6 sm:px-8 py-2.5 sm:py-3 text-sm sm:text-base hover:bg-gray-200 transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0"
                    style={{ animationDelay: '600ms' }}
                  >
                    {downloading ? (
                      <Loader2 size={18} className="animate-spin" />
                    ) : (
                      <Download size={18} />
                    )}
                    <span>Download</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleInspectFile(activeFile)}
                    className="animate-blur-fade-up inline-flex items-center gap-2 rounded-full font-medium liquid-glass px-6 sm:px-8 py-2.5 sm:py-3 text-sm sm:text-base text-white hover:text-gray-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    style={{ animationDelay: '700ms' }}
                  >
                    <span>Learn More</span>
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setActiveModal('upload')}
                    className="animate-blur-fade-up inline-flex items-center gap-2 bg-white text-black rounded-full font-medium px-6 sm:px-8 py-2.5 sm:py-3 text-sm sm:text-base hover:bg-gray-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    style={{ animationDelay: '600ms' }}
                  >
                    <Upload size={18} />
                    <span>Upload File</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveModal('vault')}
                    className="animate-blur-fade-up inline-flex items-center gap-2 rounded-full font-medium liquid-glass px-6 sm:px-8 py-2.5 sm:py-3 text-sm sm:text-base text-white hover:text-gray-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    style={{ animationDelay: '700ms' }}
                  >
                    <span>Browse Vault</span>
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </main>

      {/* Floating Liquid-Glass Modals */}
      {activeModal === 'upload' ? (
        <UploadModal
          onClose={() => setActiveModal(null)}
          onUploaded={handleUploaded}
        />
      ) : null}

      {activeModal === 'vault' ? (
        <VaultModal
          onClose={() => setActiveModal(null)}
          onSelectFile={handleSelectFile}
          onInspectFile={handleInspectFile}
          onOpenUpload={() => setActiveModal('upload')}
          refreshToken={refreshToken}
        />
      ) : null}

      {activeModal === 'search' ? (
        <LookupModal
          onClose={() => setActiveModal(null)}
          onSelectFile={handleSelectFile}
          onInspectFile={handleInspectFile}
        />
      ) : null}

      {activeModal === 'details' && inspectedFile ? (
        <DetailsModal
          file={inspectedFile}
          onClose={() => setActiveModal(null)}
        />
      ) : null}

      {activeModal === 'architecture' || activeModal === 'api' ? (
        <InfoModal
          mode={activeModal}
          onClose={() => setActiveModal(null)}
        />
      ) : null}
    </div>
  );
}

export default App;
