import { Component } from '@angular/core';

@Component({
  selector: 'app-privacy',
  standalone: true,
  template: `
    <section class="page-hero">
      <div class="container">
        <span class="hero-eyebrow">الأمان والخصوصية</span>
        <h1 class="page-title-public">سياسة الخصوصية وأمن البيانات</h1>
        <p class="page-lead">
          في منصة <strong>Doctory</strong>، نضع أمن المعلومات الطبية والتشغيلية وسريتها على رأس أولوياتنا. نتبع معايير أمنية صارمة لضمان حماية بياناتكم.
        </p>
      </div>
    </section>

    <section class="about-page-section">
      <div class="container">
        <div class="row g-4 justify-content-center">
          <div class="col-lg-6">
            <div class="security-card">
              <div class="security-card-head">
                <div class="icon-wrapper icon-wrapper--primary">
                  <i class="bi bi-lock-fill" aria-hidden="true"></i>
                </div>
                <h3 class="security-card-title">تشفير وحماية البيانات</h3>
              </div>
              <p class="security-card-desc">
                يتم تشفير جميع حركات مرور البيانات بين المتصفح والخوادم باستخدام بروتوكول <strong>HTTPS</strong> الآمن وتشفير <strong>SSL/TLS</strong>. كما يتم تشفير كلمات المرور والبيانات الحساسة في قواعد البيانات لمنع أي وصول غير مصرح به.
              </p>
            </div>
          </div>

          <div class="col-lg-6">
            <div class="security-card">
              <div class="security-card-head">
                <div class="icon-wrapper icon-wrapper--brass">
                  <i class="bi bi-shield-check" aria-hidden="true"></i>
                </div>
                <h3 class="security-card-title">عزل بيانات المشتركين</h3>
              </div>
              <p class="security-card-desc">
                نطبق نظام عزل قواعد بيانات صارم (Multi-Tenant Isolation). يضمن هذا النظام عدم إمكانية تداخل بيانات أي عيادة مشتركة مع عيادة أخرى، ويحفظ خصوصية السجلات الطبية وبيانات المرضى والأطباء الخاصة بكل عيادة على حدة.
              </p>
            </div>
          </div>

          <div class="col-lg-6">
            <div class="security-card">
              <div class="security-card-head">
                <div class="icon-wrapper icon-wrapper--green">
                  <i class="bi bi-people-fill" aria-hidden="true"></i>
                </div>
                <h3 class="security-card-title">التحكم بالصلاحيات والأدوار</h3>
              </div>
              <p class="security-card-desc">
                يعتمد النظام على إدارة الصلاحيات المبنية على الأدوار (Role-Based Access Control). لا يمكن لأي مستخدم الوصول إلى أي شاشة أو بيان إلا بعد التحقق من دوره وامتلاكه للصلاحية المناسبة (مدير نظام، مدير عيادة، كادر طبي).
              </p>
            </div>
          </div>

          <div class="col-lg-6">
            <div class="security-card">
              <div class="security-card-head">
                <div class="icon-wrapper icon-wrapper--amber">
                  <i class="bi bi-cloud-arrow-up-fill" aria-hidden="true"></i>
                </div>
                <h3 class="security-card-title">النسخ الاحتياطي المستمر</h3>
              </div>
              <p class="security-card-desc">
                نقوم بإجراء نسخ احتياطي يومي وتلقائي لقواعد البيانات والملفات التشغيلية للعيادات. يتم حفظ هذه النسخ في خوادم مشفرة ومنعزلة جغرافياً لضمان القدرة على استعادة النظام والبيانات في حالات الطوارئ دون أي فقدان للمعلومات الطبية.
              </p>
            </div>
          </div>
        </div>

        <div class="legal-card">
          <h3 class="portal-card-title">التزامنا القانوني والأخلاقي</h3>
          <p>
            نلتزم في منصة Doctory بالقوانين والتشريعات المحلية والدولية المنظمة لحماية خصوصية البيانات الطبية للمرضى (مثل معايير HIPAA وGDPR). نحن نضمن عدم بيع، أو مشاركة، أو استخدام بياناتكم أو بيانات مرضاكم لأي أغراض تسويقية أو تجارية خارج نطاق تشغيل عيادتكم.
          </p>
          <p>
            لأي استفسارات أو بلاغات أمنية تتعلق بخصوصية بياناتكم على المنصة، يرجى التواصل مع فريق حماية البيانات المخصص لدينا عبر البريد الإلكتروني:
            <span class="contact-highlight">clinichub2026&#64;gmail.com</span>
          </p>
        </div>
      </div>
    </section>
  `,
})
export class PrivacyComponent {}
