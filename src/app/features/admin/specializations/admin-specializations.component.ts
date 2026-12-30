import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { SpecializationService } from '../../../core/services/specialization.service';
import { AttachmentService } from '../../../core/services/attachment.service';
import { AttachmentUrlResolverService } from '../../../core/services/attachment-url-resolver.service';
import { MediaType, type SpecializationDto } from '../../../core/models';
import {
  ModalService,
  PaginationComponent,
  SkeletonComponent,
  ToastService,
} from '../../../shared';

@Component({
  selector: 'app-admin-specializations',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, PaginationComponent, SkeletonComponent],
  template: `
    <div>
      <div class="page-header">
        <div>
          <h1 class="page-title">
            <span class="page-title-icon"><i class="bi bi-heart-pulse" aria-hidden="true"></i></span>
            التخصصات الطبية
          </h1>
          <p class="page-header-subtitle">إدارة التخصصات الطبية وأيقوناتها وحالة ظهورها</p>
        </div>
        <div class="page-header-actions">
          <button type="button" class="btn btn-primary btn-sm" (click)="openCreate()">
            <i class="bi bi-plus-lg" aria-hidden="true"></i>
            إضافة تخصص
          </button>
        </div>
      </div>

      <div class="card p-3 mb-3">
        <div class="d-flex flex-wrap gap-2 align-items-center">
          <input
            type="text"
            class="form-input w-auto"
            aria-label="بحث في التخصصات"
            placeholder="بحث عن تخصص..."
            [value]="searchQuery()"
            (input)="onSearchInput($any($event.target).value)"
          />
          <select class="form-select w-auto" [value]="famousFilter()" (change)="onFamousFilter($any($event.target).value)">
            <option value="">كل التصنيفات</option>
            <option value="true">مميز</option>
            <option value="false">غير مميز</option>
          </select>
          <select class="form-select w-auto" [value]="activeFilter()" (change)="onActiveFilter($any($event.target).value)">
            <option value="">كل الحالات</option>
            <option value="true">نشط</option>
            <option value="false">غير نشط</option>
          </select>
        </div>
      </div>

      <div class="card p-3">
        @if (loading()) {
          <app-skeleton variant="table" [rows]="6" [columns]="6" />
        } @else if (filteredItems().length === 0) {
          <div class="text-center text-muted py-4">لا توجد تخصصات مطابقة</div>
        } @else {
          <div class="table-responsive">
            <table class="custom-table">
              <thead>
                <tr>
                  <th>الأيقونة</th>
                  <th>الاسم (عربي)</th>
                  <th>الاسم (إنجليزي)</th>
                  <th class="desc-col">الوصف</th>
                  <th>مشهور</th>
                  <th>الحالة</th>
                  <th>إجراءات</th>
                </tr>
              </thead>
              <tbody>
                @for (item of filteredItems(); track item.id) {
                  <tr>
                    <td>
                      @if (resolveIcon(item.iconUrl)) {
                        <img [src]="resolveIcon(item.iconUrl)" [alt]="item.arName" class="rounded" width="36" height="36" />
                      } @else {
                        <span class="icon-wrapper icon-wrapper--primary"><i class="bi bi-heart-pulse" aria-hidden="true"></i></span>
                      }
                    </td>
                    <td class="fw-semibold">
                      <a [routerLink]="['/admin/specializations', item.id]" class="spec-link">{{ item.arName }}</a>
                    </td>
                    <td class="text-muted">{{ item.name }}</td>
                    <td class="text-muted desc-col">{{ item.description || '—' }}</td>
                    <td>
                      <span class="badge" [class.badge-success]="item.isFamous" [class.badge-warning]="!item.isFamous">
                        {{ item.isFamous ? 'مميز' : 'غير مميز' }}
                      </span>
                    </td>
                    <td>
                      <span class="badge" [class.badge-success]="item.isActive" [class.badge-danger]="!item.isActive">
                        {{ item.isActive ? 'نشط' : 'غير نشط' }}
                      </span>
                    </td>
                    <td>
                      <div class="d-flex gap-1">
                        <a [routerLink]="['/admin/specializations', item.id]" class="btn btn-ghost btn-sm" title="تفاصيل">
                          <i class="bi bi-eye" aria-hidden="true"></i>
                        </a>
                        <button type="button" class="btn btn-ghost btn-sm" (click)="openEdit(item)" title="تعديل">
                          <i class="bi bi-pencil" aria-hidden="true"></i>
                        </button>
                        <button type="button" class="btn btn-ghost btn-sm text-danger" (click)="confirmDelete(item)" title="حذف">
                          <i class="bi bi-trash" aria-hidden="true"></i>
                        </button>
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>

          <app-pagination
            [totalCount]="totalCount()"
            [pageNumber]="pageNumber()"
            [pageSize]="pageSize()"
            [totalPages]="totalPages()"
            (pageChange)="onPageChange($event)"
          />
        }
      </div>

      @if (showModal()) {
        <div class="modal d-block" role="dialog" aria-modal="true">
          <div class="modal-dialog modal-dialog-centered">
            <div class="modal-content modal-content-custom">
              <div class="modal-header">
                <h2 class="modal-title h5 mb-0">{{ editingItem() ? 'تعديل تخصص' : 'إضافة تخصص جديد' }}</h2>
                <button type="button" class="btn-close" aria-label="إغلاق" (click)="closeModal()"></button>
              </div>
              <form [formGroup]="form" (ngSubmit)="save()">
                <div class="modal-body">
                  <div class="mb-3">
                    <label class="form-label">الاسم بالعربية</label>
                    <input type="text" class="form-input" formControlName="arName" />
                  </div>
                  <div class="mb-3">
                    <label class="form-label">الاسم بالإنجليزية</label>
                    <input type="text" class="form-input" formControlName="name" />
                  </div>
                  <div class="mb-3">
                    <label class="form-label">الوصف</label>
                    <textarea class="form-input" rows="2" formControlName="description"></textarea>
                  </div>
                  <div class="mb-3">
                    <label class="form-label">أيقونة التخصص (place=13)</label>
                    <input type="file" class="form-control" accept="image/*" (change)="onIconSelected($event)" />
                    @if (uploadingIcon()) {
                      <div class="small text-muted mt-1">جاري رفع الأيقونة...</div>
                    }
                    @if (resolveIcon(uploadedIconName())) {
                      <div class="d-flex align-items-center gap-2 mt-2">
                        <img [src]="resolveIcon(uploadedIconName())" alt="معاينة الأيقونة" class="rounded" width="48" height="48" />
                        <button type="button" class="btn btn-ghost btn-sm text-danger" (click)="clearIcon()">
                          <i class="bi bi-x-lg" aria-hidden="true"></i>
                          إزالة
                        </button>
                      </div>
                    }
                  </div>
                  <div class="d-flex gap-4">
                    <label class="form-check">
                      <input type="checkbox" class="form-check-input" formControlName="isFamous" />
                      <span class="form-check-label">تخصص مشهور</span>
                    </label>
                    <label class="form-check">
                      <input type="checkbox" class="form-check-input" formControlName="isActive" />
                      <span class="form-check-label">نشط</span>
                    </label>
                  </div>
                </div>
                <div class="modal-footer">
                  <button type="button" class="btn btn-ghost" (click)="closeModal()">إلغاء</button>
                  <button type="submit" class="btn btn-primary" [disabled]="form.invalid || saving() || uploadingIcon()">
                    {{ saving() ? 'جاري الحفظ...' : 'حفظ' }}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
        <div class="modal-backdrop fade show"></div>
      }
    </div>
  `,
})
export class AdminSpecializationsComponent implements OnInit {
  private readonly specService = inject(SpecializationService);
  private readonly attachmentService = inject(AttachmentService);
  private readonly urlResolver = inject(AttachmentUrlResolverService);
  private readonly toast = inject(ToastService);
  private readonly modal = inject(ModalService);
  private readonly fb = inject(FormBuilder);

  readonly items = signal<SpecializationDto[]>([]);
  readonly loading = signal<boolean>(true);
  readonly saving = signal<boolean>(false);
  readonly uploadingIcon = signal<boolean>(false);

  readonly pageNumber = signal<number>(1);
  readonly pageSize = signal<number>(20);
  readonly totalCount = signal<number>(0);
  readonly totalPages = signal<number>(0);
  readonly famousFilter = signal<string>('');
  readonly activeFilter = signal<string>('');
  readonly searchQuery = signal<string>('');

  readonly filteredItems = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    if (!q) return this.items();
    return this.items().filter(
      (item) =>
        item.arName.toLowerCase().includes(q) ||
        item.name.toLowerCase().includes(q) ||
        (item.description ?? '').toLowerCase().includes(q)
    );
  });

  readonly showModal = signal<boolean>(false);
  readonly editingItem = signal<SpecializationDto | null>(null);
  readonly selectedFile = signal<File | null>(null);
  readonly uploadedIconName = signal<string | null>(null);

  readonly form = this.fb.nonNullable.group({
    arName: ['', Validators.required],
    name: ['', Validators.required],
    description: [''],
    isFamous: [false],
    isActive: [true],
  });

  ngOnInit(): void {
    this.load();
  }

  resolveIcon(url?: string | null): string {
    return url ? this.urlResolver.resolve(url) : '';
  }

  onSearchInput(val: string): void {
    this.searchQuery.set(val);
  }

  clearIcon(): void {
    this.selectedFile.set(null);
    this.uploadedIconName.set(null);
  }

  onFamousFilter(val: string): void {
    this.famousFilter.set(val);
    this.pageNumber.set(1);
    this.load();
  }

  onActiveFilter(val: string): void {
    this.activeFilter.set(val);
    this.pageNumber.set(1);
    this.load();
  }

  onPageChange(page: number): void {
    this.pageNumber.set(page);
    this.load();
  }

  load(): void {
    this.loading.set(true);
    const isFamous = this.famousFilter() === '' ? null : this.famousFilter() === 'true';
    const isActive = this.activeFilter() === '' ? null : this.activeFilter() === 'true';

    this.specService.getAll(this.pageNumber(), this.pageSize(), isFamous, isActive).subscribe({
      next: (res) => {
        this.items.set(res.items);
        this.totalCount.set(res.totalCount);
        this.totalPages.set(res.totalPages);
        this.loading.set(false);
      },
      error: (err) => {
        this.toast.error(err?.message || 'تعذر تحميل التخصصات');
        this.loading.set(false);
      },
    });
  }

  openCreate(): void {
    this.editingItem.set(null);
    this.selectedFile.set(null);
    this.uploadedIconName.set(null);
    this.form.reset({ arName: '', name: '', description: '', isFamous: false, isActive: true });
    this.showModal.set(true);
  }

  openEdit(item: SpecializationDto): void {
    this.editingItem.set(item);
    this.selectedFile.set(null);
    this.uploadedIconName.set(item.iconUrl ?? null);
    this.form.reset({
      arName: item.arName,
      name: item.name,
      description: item.description ?? '',
      isFamous: item.isFamous,
      isActive: item.isActive,
    });
    this.showModal.set(true);
  }

  closeModal(): void {
    this.showModal.set(false);
  }

  onIconSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    this.selectedFile.set(file);
    this.uploadingIcon.set(true);
    this.attachmentService
      .uploadAttachment({ file, place: 13, fileType: MediaType.Image })
      .subscribe({
        next: (fileName) => {
          this.uploadedIconName.set(fileName);
          this.uploadingIcon.set(false);
        },
        error: (err) => {
          this.toast.error(err?.message || 'فشل رفع الأيقونة');
          this.uploadingIcon.set(false);
        },
      });
  }

  save(): void {
    if (this.form.invalid) return;
    this.saving.set(true);
    const v = this.form.getRawValue();
    const editing = this.editingItem();

    const onSuccess = () => {
      this.toast.success(editing ? 'تم تحديث التخصص بنجاح' : 'تم إنشاء التخصص بنجاح');
      this.saving.set(false);
      this.showModal.set(false);
      this.load();
    };
    const onError = (err: unknown) => {
      const message = err instanceof Error ? err.message : 'تعذر حفظ التخصص';
      this.toast.error(message);
      this.saving.set(false);
    };

    if (editing) {
      this.specService
        .update({
          id: editing.id,
          name: v.name,
          arName: v.arName,
          description: v.description || null,
          icon: this.uploadedIconName() || null,
          currentIcon: this.uploadedIconName() || null,
          isFamous: v.isFamous,
          isActive: v.isActive,
        })
        .subscribe({ next: onSuccess, error: onError });
    } else {
      this.specService
        .create({
          name: v.name,
          arName: v.arName,
          description: v.description || null,
          icon: this.uploadedIconName() || null,
          isFamous: v.isFamous,
          isActive: v.isActive,
        })
        .subscribe({ next: onSuccess, error: onError });
    }
  }

  async confirmDelete(item: SpecializationDto): Promise<void> {
    const ok = await this.modal.confirm(`هل أنت متأكد من حذف تخصص «${item.arName || item.name || 'هذا التخصص'}»؟`);
    if (!ok) return;
    this.specService.delete(item.id).subscribe({
      next: () => {
        this.toast.success('تم حذف التخصص بنجاح');
        this.load();
      },
      error: (err) => this.toast.error(err?.message || 'تعذر حذف التخصص'),
    });
  }
}
