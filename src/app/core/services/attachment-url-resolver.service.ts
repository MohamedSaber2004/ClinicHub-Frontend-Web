import { Injectable } from '@angular/core';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class AttachmentUrlResolverService {
  private readonly baseUrl = (environment.filesBaseUrl || environment.apiBaseUrl || '')
    .trim()
    .replace(/\/+$/, '');

  resolve(fileName: string | null | undefined): string {
    if (!fileName || !fileName.trim()) {
      return '';
    }

    const trimmed = fileName.trim();
    if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
      return trimmed;
    }

    let clean = trimmed.replace(/^\/+/, '');
    if (clean.toLowerCase().startsWith('files/')) {
      clean = clean.slice('files/'.length);
    }

    return this.baseUrl ? `${this.baseUrl}/files/${clean}` : `/files/${clean}`;
  }
}
