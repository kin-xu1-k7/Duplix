import type { ApiError, FileResponse, PageResponse, UploadResult } from '../types/duplix';

const BASE_URL = '/api/v1/files';

export class DuplixApiError extends Error {
  public readonly status: number;
  public readonly apiError: ApiError | null;

  constructor(status: number, message: string, apiError: ApiError | null = null) {
    super(message);
    this.name = 'DuplixApiError';
    this.status = status;
    this.apiError = apiError;
  }
}

async function parseErrorResponse(response: Response): Promise<DuplixApiError> {
  let parsed: ApiError | null = null;
  try {
    parsed = (await response.json()) as ApiError;
  } catch {
    parsed = null;
  }
  const message =
    parsed?.message ||
    (response.status === 413
      ? 'Uploaded file exceeds the configured size limit'
      : response.status === 404
        ? 'File record was not found'
        : `Request failed with status ${response.status}`);
  return new DuplixApiError(response.status, message, parsed);
}

export async function uploadFile(file: File): Promise<UploadResult> {
  const formData = new FormData();
  formData.append('file', file);

  const response = await fetch(BASE_URL, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }

  const data = (await response.json()) as FileResponse;
  return {
    file: data,
    httpStatus: response.status,
    duplicateHeader: response.headers.get('X-Duplicate'),
  };
}

export async function listFiles(page = 0, size = 20): Promise<PageResponse<FileResponse>> {
  const safePage = Math.max(0, Math.floor(page));
  const safeSize = Math.max(1, Math.min(Math.floor(size), 100));
  const response = await fetch(`${BASE_URL}?page=${safePage}&size=${safeSize}`);
  if (!response.ok) {
    throw await parseErrorResponse(response);
  }
  return (await response.json()) as PageResponse<FileResponse>;
}

export async function getFileById(id: number): Promise<FileResponse> {
  const response = await fetch(`${BASE_URL}/${encodeURIComponent(String(id))}`);
  if (!response.ok) {
    throw await parseErrorResponse(response);
  }
  return (await response.json()) as FileResponse;
}

export function getDownloadUrl(id: number): string {
  return `${BASE_URL}/${encodeURIComponent(String(id))}/content`;
}

export async function downloadFile(file: FileResponse): Promise<void> {
  const url = getDownloadUrl(file.id);
  const response = await fetch(url);
  if (!response.ok) {
    throw await parseErrorResponse(response);
  }
  const blob = await response.blob();
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = objectUrl;
  anchor.download = file.filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(objectUrl);
}
