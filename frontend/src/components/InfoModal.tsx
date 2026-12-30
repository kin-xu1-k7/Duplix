import { CopyCheck, ExternalLink, Fingerprint, RefreshCw, ShieldCheck, Upload } from 'lucide-react';
import { ModalShell } from './ModalShell';

interface InfoModalProps {
  mode: 'architecture' | 'api';
  onClose: () => void;
}

const ENDPOINTS = [
  { method: 'POST', path: '/api/v1/files', summary: 'Upload a file. Returns 201 for a new file or 200 for a duplicate.' },
  { method: 'GET', path: '/api/v1/files', summary: 'Retrieve stored files with pagination.' },
  { method: 'GET', path: '/api/v1/files/{id}', summary: 'Retrieve metadata for a specific file.' },
  { method: 'GET', path: '/api/v1/files/{id}/content', summary: 'Download a stored file.' },
];

const PIPELINE_STEPS = [
  {
    number: '01',
    title: 'Upload',
    description: 'Files are uploaded in small chunks while Duplix calculates a SHA-256 hash.',
    icon: Upload,
  },
  {
    number: '02',
    title: 'Identify',
    description: 'Each file is identified by its content, not its filename.',
    icon: Fingerprint,
  },
  {
    number: '03',
    title: 'Detect',
    description: 'If an identical file already exists, Duplix reuses the existing copy.',
    icon: CopyCheck,
  },
  {
    number: '04',
    title: 'Recover',
    description: 'If a stored file is missing, Duplix restores it during re-upload.',
    icon: RefreshCw,
  },
  {
    number: '05',
    title: 'Protect',
    description: 'Concurrent uploads are handled safely to prevent duplicate records.',
    icon: ShieldCheck,
  },
];

export function InfoModal({ mode, onClose }: InfoModalProps) {
  if (mode === 'architecture') {
    return (
      <ModalShell
        title="How Deduplication Works"
        subtitle="Duplix checks file contents and stores identical files only once."
        onClose={onClose}
      >
        <div className="divide-y divide-white/10">
          {PIPELINE_STEPS.map(({ number, title, description, icon: Icon }) => (
            <div key={number} className="flex items-start gap-4 py-4 first:pt-0 last:pb-0">
              <div className="w-9 h-9 rounded-full liquid-glass flex items-center justify-center text-white shrink-0 mt-0.5">
                <Icon size={16} />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-medium text-white">
                  <span className="font-mono tabular-nums text-gray-400 mr-2">{number}</span>
                  <span>— {title}</span>
                </h3>
                <p className="mt-1 text-sm text-gray-400 leading-relaxed">{description}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-6 pt-5 border-t border-white/10 grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
          <div>
            <p className="text-xs text-gray-400">Hashing</p>
            <p className="mt-1 text-white font-medium">SHA-256</p>
          </div>
          <div>
            <p className="text-xs text-gray-400">Chunk size</p>
            <p className="mt-1 text-white font-medium tabular-nums">64 KiB</p>
          </div>
          <div>
            <p className="text-xs text-gray-400">Upload limit</p>
            <p className="mt-1 text-white font-medium tabular-nums">1 GiB</p>
          </div>
        </div>
      </ModalShell>
    );
  }

  return (
    <ModalShell
      title="API Documentation"
      subtitle="Explore the REST endpoints powering DUPLIX."
      onClose={onClose}
    >
      <div className="space-y-3">
        {ENDPOINTS.map((ep) => (
          <div
            key={`${ep.method}-${ep.path}`}
            className="rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 flex flex-col sm:flex-row sm:items-baseline gap-2 sm:gap-4"
          >
            <code className="text-xs font-mono text-white whitespace-nowrap shrink-0">
              {ep.method} {ep.path}
            </code>
            <p className="text-xs text-gray-400 leading-relaxed">{ep.summary}</p>
          </div>
        ))}
      </div>

      <div className="mt-5 flex flex-wrap gap-3">
        <a
          href="/swagger-ui/index.html"
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2 bg-white text-black rounded-full font-medium px-5 py-2 text-xs hover:bg-gray-200 transition-colors"
        >
          <span>Open Swagger UI</span>
          <ExternalLink size={13} />
        </a>
        <a
          href="/v3/api-docs"
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2 rounded-full liquid-glass px-5 py-2 text-xs text-white hover:text-gray-200"
        >
          <span>OpenAPI JSON</span>
          <ExternalLink size={13} />
        </a>
      </div>
    </ModalShell>
  );
}
