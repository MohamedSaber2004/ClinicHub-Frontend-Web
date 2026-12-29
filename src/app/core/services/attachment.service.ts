import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, map } from 'rxjs';
import { ApiRoutes } from '../constants/api-routes';
import type {
  DownloadAttachmentRequest,
  DownloadAttachmentResponse,
  UpdateAttachmentRequest,
  UploadAttachmentRequest,
  UploadMultipleAttachmentsRequest,
} from '../models';
import { buildParams, handleApiError, mapData, unwrapData } from './api-http.util';

@Injectable({ providedIn: 'root' })
export class AttachmentService {
  private readonly http = inject(HttpClient);

  uploadAttachment(request: UploadAttachmentRequest): Observable<string> {
    const formData = new FormData();
    formData.append('File', request.file, request.file.name);
    formData.append('Place', String(request.place));
    formData.append('FileType', String(request.fileType));

    return this.http.post<unknown>(ApiRoutes.attachments.upload, formData).pipe(
      map((res) => this.extractFileName(res)),
      catchError(handleApiError('حدث خطأ في رفع الملف'))
    );
  }

  uploadMultipleAttachments(request: UploadMultipleAttachmentsRequest): Observable<string[]> {
    const formData = new FormData();

    if (request.images?.length) {
      for (const file of request.images) {
        formData.append('Images', file, file.name);
      }
    }
    formData.append('ImagesPlace', String(request.imagesPlace ?? 0));

    if (request.videos?.length) {
      for (const file of request.videos) {
        formData.append('Videos', file, file.name);
      }
    }
    formData.append('VideosPlace', String(request.videosPlace ?? 0));

    if (request.audios?.length) {
      for (const file of request.audios) {
        formData.append('Audios', file, file.name);
      }
    }
    formData.append('AudiosPlace', String(request.audiosPlace ?? 0));

    if (request.documents?.length) {
      for (const file of request.documents) {
        formData.append('Documents', file, file.name);
      }
    }
    formData.append('DocumentsPlace', String(request.documentsPlace ?? 0));

    return this.http
      .post<unknown>(ApiRoutes.attachments.uploadMultiple, formData)
      .pipe(mapData<string[]>('حدث خطأ في رفع الملفات'));
  }

  updateAttachment(request: UpdateAttachmentRequest): Observable<string> {
    const formData = new FormData();
    formData.append('File', request.file, request.file.name);
    if (request.oldFileName) {
      formData.append('OldFileName', request.oldFileName);
    }
    formData.append('Place', String(request.place));
    formData.append('FileType', String(request.fileType));

    const url = ApiRoutes.attachments.update(request.oldFileName || request.file.name);
    return this.http.put<unknown>(url, formData).pipe(
      map((res) => this.extractFileName(res)),
      catchError(handleApiError('حدث خطأ في تحديث الملف'))
    );
  }

  downloadAttachment(request: DownloadAttachmentRequest): Observable<DownloadAttachmentResponse> {
    const url =
      ApiRoutes.attachments.download +
      buildParams({ Place: request.place, FileName: request.fileName });
    return this.http
      .get<unknown>(url)
      .pipe(mapData<DownloadAttachmentResponse>('حدث خطأ في تحميل الملف'));
  }

  private extractFileName(body: unknown): string {
    if (typeof body === 'string') return body;
    const data = unwrapData<unknown>(body);
    if (typeof data === 'string') return data;
    if (data && typeof data === 'object') {
      const obj = data as Record<string, unknown>;
      const candidate =
        obj['filename'] ??
        obj['fileName'] ??
        obj['FileName'] ??
        obj['url'] ??
        obj['Url'] ??
        obj['URL'] ??
        obj['path'] ??
        obj['Path'] ??
        obj['file'] ??
        obj['File'] ??
        obj['name'] ??
        obj['Name'];
      if (typeof candidate === 'string') return candidate;
    }
    if (body && typeof body === 'object') {
      const msg = (body as Record<string, unknown>)['message'] ?? (body as Record<string, unknown>)['Message'];
      if (typeof msg === 'string') return msg;
    }
    return '';
  }
}
