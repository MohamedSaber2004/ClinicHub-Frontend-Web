import type { ClinicStatus, DevicePlatform, Gender, MediaType, SubscriptionStatus, UserType, VerificationStatus } from './enums';

export interface ApiResponse<TData> {
  success: boolean;
  data?: TData | null;
  message?: string | null;
  statusCode: number;
}

export interface PagginatedResult<T> {
  items: T[];
  pageNumber: number;
  pageSize: number;
  totalPages: number;
  totalCount: number;
}

export interface ApiErrorInfo {
  statusCode: number;
  message: string;
  errors?: string[];
  raw?: unknown;
}

export interface DownloadAttachmentResponse {
  contentType?: string;
  fileName?: string;
  base64Content?: string;
  url?: string;
  [key: string]: unknown;
}

export interface UploadAttachmentRequest {
  file: File;
  place: number;
  fileType: MediaType;
}

export interface UploadMultipleAttachmentsRequest {
  images?: File[];
  imagesPlace?: number;
  videos?: File[];
  videosPlace?: number;
  audios?: File[];
  audiosPlace?: number;
  documents?: File[];
  documentsPlace?: number;
}

export interface UpdateAttachmentRequest {
  file: File;
  oldFileName?: string | null;
  place: number;
  fileType: MediaType;
}

export interface DownloadAttachmentRequest {
  place: number;
  fileName: string;
}

export interface StatCardDto {
  value: string;
  label: string;
  iconColor: string;
  svgPath: string;
}

export type {
  ClinicStatus,
  DevicePlatform,
  Gender,
  MediaType,
  SubscriptionStatus,
  UserType,
  VerificationStatus,
};
