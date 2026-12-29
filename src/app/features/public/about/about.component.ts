import { Component } from '@angular/core';

@Component({
  selector: 'app-about',
  standalone: true,
  template: `
    <section class="page-hero">
      <div class="container">
        <span class="hero-eyebrow">من نحن</span>
        <h1 class="page-title-public">من نحن - منصة Doctory</h1>
        <p class="page-lead">
          نحن نقدم الحل الوسيط الذكي الذي يربط بين المشرف العام للنظام وملاك العيادات الفردية لتسهيل الإشراف، المتابعة، والتشغيل الرقمي المتكامل.
        </p>
      </div>
    </section>

    <section class="about-page-section">
      <div class="container">
        <div class="row align-items-center g-5">
          <div class="col-lg-6">
            <span class="hero-eyebrow">رؤيتنا</span>
            <h2 class="about-title">رؤيتنا في إدارة الرعاية الطبية</h2>
            <p class="about-lead">
              منصة <strong>Doctory</strong> ليست موقعاً للمرضى لحجز المواعيد الفردية، بل هي نظام وسيط متقدم (Clinic Management SaaS System) يتيح لمدير النظام (Admin) وملاك العيادات المشتركين (Clinic Owners) التحكم الكامل والإشراف المتبادل على الأنشطة الطبية والتشغيلية اليومية.
            </p>
            <ul class="check-list">
              <li class="check-item">
                <i class="bi bi-check2" aria-hidden="true"></i>
                <div>
                  <h4 class="check-item-title">تمكين ملاك العيادات</h4>
                  <p class="check-item-desc">توفير لوحات تحكم متطورة ومخصصة لكل عيادة لمتابعة الأطباء والمرضى والانتظار والجدولة بشكل مستقل وسهل.</p>
                </div>
              </li>
              <li class="check-item">
                <i class="bi bi-check2" aria-hidden="true"></i>
                <div>
                  <h4 class="check-item-title">تسهيل إشراف الإدارة</h4>
                  <p class="check-item-desc">تمكين المشرفين العامين من مراقبة كفاءة العيادات وتراخيصها وحركتها الإجمالية من بوابة مركزية موحدة.</p>
                </div>
              </li>
            </ul>
          </div>

          <div class="col-lg-6">
            <div class="ecosystem-card">
              <h3 class="ecosystem-title">النظام البيئي لمنصتنا</h3>
              <div class="eco-list">
                <div class="eco-row">
                  <span class="eco-number">01</span>
                  <div>
                    <h5 class="eco-name">مدير النظام (System Admin)</h5>
                    <p class="eco-desc">يملك الصلاحية الكاملة لإعداد المنصة، إنشاء العيادات، وتعيين ملاك العيادات المشرفين.</p>
                  </div>
                </div>
                <div class="eco-row">
                  <span class="eco-number">02</span>
                  <div>
                    <h5 class="eco-name">مالك العيادة (Clinic Owner)</h5>
                    <p class="eco-desc">يدير شؤون عيادته الداخلية، مثل الأطباء، المواعيد، والسجلات الطبية للمرضى.</p>
                  </div>
                </div>
                <div class="eco-row">
                  <span class="eco-number">03</span>
                  <div>
                    <h5 class="eco-name">تشغيل العيادات (Staff / Doctors)</h5>
                    <p class="eco-desc">تفاعل مباشر مع النظام لإتمام الكشوفات وإرسال التنبيهات.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="row g-4 justify-content-center mt-3">
          <div class="col-md-4">
            <div class="feature-card">
              <div class="icon-wrapper icon-wrapper--primary">
                <i class="bi bi-bar-chart-fill" aria-hidden="true"></i>
              </div>
              <h4 class="feature-card-title">تقارير موحدة</h4>
              <p class="feature-card-desc">تحليلات ذكية وسريعة توضح أداء وتطور وسرعة الاستجابة لجميع العيادات المسجلة في النظام.</p>
            </div>
          </div>
          <div class="col-md-4">
            <div class="feature-card">
              <div class="icon-wrapper icon-wrapper--amber">
                <i class="bi bi-gear-fill" aria-hidden="true"></i>
              </div>
              <h4 class="feature-card-title">تحكم مرن</h4>
              <p class="feature-card-desc">قدرة عالية على تفعيل أو تعطيل الاشتراكات، إدارة المواعيد، وإعداد الموظفين بسهولة.</p>
            </div>
          </div>
          <div class="col-md-4">
            <div class="feature-card">
              <div class="icon-wrapper icon-wrapper--brass">
                <i class="bi bi-lock-fill" aria-hidden="true"></i>
              </div>
              <h4 class="feature-card-title">خصوصية وأمان</h4>
              <p class="feature-card-desc">فصل كامل بين بيانات العيادات المختلفة لضمان سرية معلومات المرضى وملاك العيادات.</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  `,
})
export class AboutComponent {}
