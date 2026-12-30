import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { SpecializationService } from '../../../core/services/specialization.service';
import { AttachmentUrlResolverService } from '../../../core/services/attachment-url-resolver.service';
import type { SpecializationDto } from '../../../core/models';
import { ImageFallbackDirective, SkeletonComponent } from '../../../shared';

@Component({
  selector: 'app-admin-specialization-detail',
  standalone: true,
  imports: [CommonModule, RouterLink, ImageFallbackDirective, SkeletonComponent],
  template: `
    <div>
      <div class="page-header">
        <div>
          <h1 class="page-title">
            <span class="page-title-icon"><i class="bi bi-heart-pulse" aria-hidden="true"></i></span>
            تفاصيل التخصص
          </h1>
        </div>
        <div class="page-header-actions">
          <a routerLink="/admin/specializations" class="btn btn-ghost btn-sm">
            <i class="bi bi-arrow-right" aria-hidden="true"></i>
            العودة للتخصصات
          </a>
        </div>
      </div>

      @if (loading()) {
        <app-skeleton variant="detail" />
      } @else if (errorMessage()) {
        <div class="alert alert-danger">{{ errorMessage() }}</div>
      } @else if (spec()) {
        <div class="card p-4">
          <div class="d-flex align-items-center gap-3 mb-4">
            @if (iconUrl()) {
              <img [src]="iconUrl()" [alt]="spec()!.arName" appFallback="clinic" class="rounded" width="64" height="64" />
            } @else {
              <div class="icon-wrapper icon-wrapper--primary"><i class="bi bi-heart-pulse" aria-hidden="true"></i></div>
            }
            <div>
              <h2 class="h4 mb-1">{{ spec()!.arName }}</h2>
              <div class="text-muted">{{ spec()!.name }}</div>
            </div>
          </div>

          <div class="d-flex gap-2 mb-3">
            <span class="badge" [class.badge-success]="spec()!.isActive" [class.badge-danger]="!spec()!.isActive">
              {{ spec()!.isActive ? 'نشط' : 'غير نشط' }}
            </span>
            <span class="badge" [class.badge-warning]="spec()!.isFamous" [class.badge-info]="!spec()!.isFamous">
              {{ spec()!.isFamous ? 'تخصص مشهور' : 'تخصص عادي' }}
            </span>
          </div>

          <p class="mb-0 text-muted">{{ spec()!.description || 'لا يوجد وصف مسجل لهذا التخصص.' }}</p>
        </div>
      }
    </div>
  `,
})
export class AdminSpecializationDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly specService = inject(SpecializationService);
  private readonly urlResolver = inject(AttachmentUrlResolverService);

  readonly spec = signal<SpecializationDto | null>(null);
  readonly loading = signal<boolean>(true);
  readonly errorMessage = signal<string | null>(null);

  iconUrl(): string {
    const raw = this.spec()?.iconUrl;
    return raw ? this.urlResolver.resolve(raw) : '';
  }

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) {
      this.errorMessage.set('معرف التخصص غير صالح');
      this.loading.set(false);
      return;
    }

    this.specService.getById(id).subscribe({
      next: (res) => {
        if (res.data) this.spec.set(res.data);
        else this.errorMessage.set('التخصص غير موجود');
        this.loading.set(false);
      },
      error: (err) => {
        this.errorMessage.set(err?.message || 'تعذر تحميل تفاصيل التخصص');
        this.loading.set(false);
      },
    });
  }
}
