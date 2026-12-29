import type { Routes } from '@angular/router';

export const DOCTOR_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./dashboard/doctor-dashboard.component').then((m) => m.DoctorDashboardComponent),
  },
  {
    path: 'appointments',
    loadComponent: () =>
      import('./appointments/doctor-appointments.component').then((m) => m.DoctorAppointmentsComponent),
  },
  {
    path: 'patients',
    loadComponent: () =>
      import('./patients/doctor-patients.component').then((m) => m.DoctorPatientsComponent),
  },
  {
    path: 'patients/:patientId/history',
    loadComponent: () =>
      import('./patient-history/doctor-patient-history.component').then(
        (m) => m.DoctorPatientHistoryComponent
      ),
  },
  {
    path: 'patient-history/:patientId',
    redirectTo: 'patients/:patientId/history',
    pathMatch: 'full',
  },
  {
    path: 'availability',
    loadComponent: () =>
      import('./availability/doctor-availability.component').then(
        (m) => m.DoctorAvailabilityComponent
      ),
  },
  {
    path: 'ratings',
    loadComponent: () =>
      import('./ratings/doctor-ratings.component').then((m) => m.DoctorRatingsComponent),
  },
  {
    path: 'notifications',
    loadComponent: () =>
      import('./notifications/doctor-notifications.component').then(
        (m) => m.DoctorNotificationsComponent
      ),
  },
  {
    path: 'profile',
    loadComponent: () =>
      import('./profile/doctor-profile.component').then((m) => m.DoctorProfileComponent),
  },
];
