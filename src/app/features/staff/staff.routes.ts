import type { Routes } from '@angular/router';

export const STAFF_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./dashboard/staff-dashboard.component').then((m) => m.StaffDashboardComponent),
  },
  {
    path: 'appointments',
    loadComponent: () =>
      import('./appointments/staff-appointments.component').then(
        (m) => m.StaffAppointmentsComponent
      ),
  },
  {
    path: 'queue',
    loadComponent: () =>
      import('./queue/staff-queue.component').then((m) => m.StaffQueueComponent),
  },
  {
    path: 'register-patient',
    loadComponent: () =>
      import('./register-patient/staff-register-patient.component').then(
        (m) => m.StaffRegisterPatientComponent
      ),
  },
  {
    path: 'doctors/:doctorId/schedule',
    loadComponent: () =>
      import('./doctor-schedule/staff-doctor-schedule.component').then(
        (m) => m.StaffDoctorScheduleComponent
      ),
  },
  {
    path: 'doctor-schedule/:doctorId',
    redirectTo: 'doctors/:doctorId/schedule',
    pathMatch: 'full',
  },
  {
    path: 'notifications',
    loadComponent: () =>
      import('./notifications/staff-notifications.component').then(
        (m) => m.StaffNotificationsComponent
      ),
  },
  {
    path: 'profile',
    loadComponent: () =>
      import('./profile/staff-profile.component').then((m) => m.StaffProfileComponent),
  },
];
