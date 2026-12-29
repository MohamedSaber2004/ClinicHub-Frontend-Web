import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

/**
 * Static mock/preview UI — backend stats/settings API for Patient Portal does not exist yet.
 */
@Component({
  selector: 'app-clinic-patient-portal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="co-page">
      <div class="alert alert-warning" role="alert">
        <i class="bi bi-info-circle-fill"></i>
        <strong>معاينة تجريبية (Mock Preview):</strong>
        البيانات والإعدادات المعروضة في هذه الصفحة تجريبية للعرض فقط؛ واجهة برمجة التطبيقات الخاصة بإحصائيات وإعدادات بوابة المرضى غير متوفرة حالياً في الخادم.
      </div>

      <div class="page-header co-page-head">
        <div>
          <h2 class="page-title">
            <span class="page-title-icon">
              <i class="bi bi-window-chat"></i>
            </span>
            بوابة المرضى وإدارتها (معاينة)
          </h2>
          <p class="page-header-subtitle">الرسائل المباشرة والإحصائيات وخدمات البوابة المتاحة للمرضى</p>
        </div>
        <div class="page-header-actions">
          <span class="badge badge-warning badge-lg badge--dot">
            بيانات تجريبية (Preview)
          </span>
        </div>
      </div>

      <div class="co-cols">
        <div class="co-doc lift">
          <div class="co-doc-head">
            <h3 class="co-doc-title"><i class="bi bi-chat-dots"></i> الرسائل والدردشات (بيانات تجريبية)</h3>
          </div>

          <div class="portal-chat-list co-chat">
            @for (chat of mockChats; track chat.name) {
              <div class="portal-chat-item co-chat-item">
                <div class="co-chat-who">
                  <strong>{{ chat.name }}</strong>
                  <span class="portal-chat-time"><i class="bi bi-clock"></i> {{ chat.time }}</span>
                </div>
                <p class="portal-chat-message">{{ chat.message }}</p>
                <div class="portal-chat-reply">
                  <input type="text" class="form-input form-input-sm" placeholder="اكتب ردك هنا (معاينة فقط)..." disabled />
                  <button type="button" class="btn btn-primary btn-sm" disabled>
                    <i class="bi bi-send"></i> إرسال
                  </button>
                </div>
              </div>
            }
          </div>
        </div>

        <div class="co-side">
          <div class="co-doc lift">
            <div class="co-doc-head">
              <h3 class="co-doc-title"><i class="bi bi-bar-chart"></i> إحصائيات استخدام البوابة (تجريبية)</h3>
            </div>

            <div class="co-kv-list">
              <div class="co-kv">
                <span class="co-kv-label"><i class="bi bi-people"></i> المرضى النشطين على التطبيق</span>
                <strong class="co-kv-value portal-stat-value">1,240 مريض</strong>
              </div>
              <div class="co-kv">
                <span class="co-kv-label"><i class="bi bi-file-earmark-arrow-up"></i> التحاليل المرفوعة الكترونياً</span>
                <strong class="co-kv-value portal-stat-value">348 ملف</strong>
              </div>
              <div class="co-kv">
                <span class="co-kv-label"><i class="bi bi-star"></i> التقييمات الإيجابية للخدمة</span>
                <strong class="co-kv-value portal-stat-value text-success">94.2%</strong>
              </div>
            </div>
          </div>

          <div class="co-doc lift">
            <div class="co-doc-head">
              <h3 class="co-doc-title"><i class="bi bi-toggles"></i> تفعيل خدمات البوابة (تجريبي)</h3>
            </div>

            <div class="portal-toggle-list">
              <div class="portal-toggle-row">
                <span>تفعيل عرض الروشتات الطبية الإلكترونية</span>
                <label class="form-toggle mb-0">
                  <input type="checkbox" [ngModel]="rxEnabled()" (ngModelChange)="rxEnabled.set($event)" />
                  <span class="toggle-track"></span>
                </label>
              </div>
              <div class="portal-toggle-row">
                <span>تفعيل المحادثات المباشرة مع العيادات</span>
                <label class="form-toggle mb-0">
                  <input type="checkbox" [ngModel]="chatEnabled()" (ngModelChange)="chatEnabled.set($event)" />
                  <span class="toggle-track"></span>
                </label>
              </div>
              <div class="portal-toggle-row">
                <span>السماح للمريض بتحميل نتائج المعامل والأشعة</span>
                <label class="form-toggle mb-0">
                  <input type="checkbox" [ngModel]="labsEnabled()" (ngModelChange)="labsEnabled.set($event)" />
                  <span class="toggle-track"></span>
                </label>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class ClinicPatientPortalComponent {
  readonly rxEnabled = signal(true);
  readonly chatEnabled = signal(true);
  readonly labsEnabled = signal(true);

  readonly mockChats = [
    {
      name: 'سليمان أحمد (مريض)',
      time: 'منذ 10 دقائق',
      message: '"السلام عليكم دكتور، هل يمكنني الاستفسار عن مواعيد عيادة القلب للغد؟"',
    },
    {
      name: 'هدى عمر (مريض)',
      time: 'منذ ساعتين',
      message: '"لقد تم إرسال ملف التحاليل الخاصة بي عبر البوابة، أرجو تأكيد الاستلام."',
    },
  ];
}
