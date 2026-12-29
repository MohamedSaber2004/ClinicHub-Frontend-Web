import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';

export type UserSubSidebarSection = 'overview' | 'visits' | 'requests' | 'payments';

@Component({
  selector: 'app-user-sub-sidebar',
  standalone: true,
  imports: [RouterLink],
  template: `
    <nav class="sub-sidebar" aria-label="أقسام الملف">
      <div class="sub-sidebar-header">
        <a routerLink="/admin/users" class="sub-sidebar-back">
          <i class="bi bi-arrow-right" aria-hidden="true"></i>
          المستخدمون
        </a>
      </div>

      <a
        class="sub-sidebar-item"
        [class.active]="activeSection() === 'overview'"
        [routerLink]="['/admin/users', userId(), 'overview']"
        [attr.aria-current]="activeSection() === 'overview' ? 'page' : null"
      >
        <i class="bi bi-person-lines-fill" aria-hidden="true"></i>
        نظرة عامة
      </a>

      @if (showVisits()) {
        <a
          class="sub-sidebar-item"
          [class.active]="activeSection() === 'visits'"
          [routerLink]="['/admin/users', userId(), 'visits']"
          [attr.aria-current]="activeSection() === 'visits' ? 'page' : null"
        >
          <i class="bi bi-clipboard2-check" aria-hidden="true"></i>
          الزيارات والتقييمات
        </a>
      }

      @if (showRequests()) {
        <a
          class="sub-sidebar-item"
          [class.active]="activeSection() === 'requests'"
          [routerLink]="['/admin/users', userId(), 'requests']"
          [attr.aria-current]="activeSection() === 'requests' ? 'page' : null"
        >
          <i class="bi bi-inboxes" aria-hidden="true"></i>
          الطلبات
        </a>
      }

      @if (showPayments()) {
        <a
          class="sub-sidebar-item"
          [class.active]="activeSection() === 'payments'"
          [routerLink]="['/admin/users', userId(), 'payments']"
          [attr.aria-current]="activeSection() === 'payments' ? 'page' : null"
        >
          <i class="bi bi-credit-card" aria-hidden="true"></i>
          المدفوعات
        </a>
      }
    </nav>
  `,
})
export class UserSubSidebarComponent {
  readonly userId = input.required<string>();
  readonly activeSection = input<UserSubSidebarSection>('overview');
  readonly roles = input<string[]>([]);
  readonly isFreelanceDoctor = input<boolean>(false);

  private readonly isPatient = computed(() => this.roles().length === 0);

  private hasRole(...names: string[]): boolean {
    const current = this.roles();
    return names.some((n) => current.includes(n));
  }

  readonly showVisits = computed(
    () => !this.isFreelanceDoctor() && (this.isPatient() || this.hasRole('Doctor')),
  );

  readonly showRequests = computed(
    () =>
      !this.isFreelanceDoctor() &&
      this.hasRole('Doctor', 'ClinicStaff', 'ClinicOwner', 'ClinicManager'),
  );

  readonly showPayments = computed(
    () =>
      !this.isFreelanceDoctor() &&
      (this.isPatient() || this.hasRole('ClinicOwner', 'ClinicManager')),
  );
}
