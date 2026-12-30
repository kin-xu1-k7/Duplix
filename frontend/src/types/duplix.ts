export interface FileResponse {
  id: number;
  filename: string;
  mediaType: string;
  sizeBytes: number;
  sha256: string;
  createdAt: string;
  duplicate: boolean;
}

export interface PageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
  numberOfElements: number;
  first: boolean;
  last: boolean;
  empty: boolean;
}

export interface ApiError {
  timestamp: string;
  status: number;
  error: string;
  message: string;
  path: string;
  fields: Record<string, string>;
}

export interface UploadResult {
  file: FileResponse;
  httpStatus: number;
  duplicateHeader: string | null;
}

export type ActiveModal =
  | null
  | 'upload'
  | 'vault'
  | 'search'
  | 'details'
  | 'architecture'
  | 'api';
