import { Routes } from '@angular/router';

import { AdminLayout } from './admin-layout';

/** Admin area (UC06). Loaded only for admins; guarded by roleGuard('admin') in app.routes.ts. */
export const ADMIN_ROUTES: Routes = [
  {
    path: '',
    component: AdminLayout,
    children: [
      {
        path: '',
        title: 'Admin · RePairLink',
        loadComponent: () => import('./admin-dashboard-page').then((m) => m.AdminDashboardPage),
      },
      {
        path: 'providers',
        title: 'Providers · Admin',
        loadComponent: () => import('./admin-providers-page').then((m) => m.AdminProvidersPage),
      },
      {
        path: 'users',
        title: 'Users · Admin',
        loadComponent: () => import('./admin-users-page').then((m) => m.AdminUsersPage),
      },
      {
        path: 'requests',
        title: 'Requests · Admin',
        loadComponent: () => import('./admin-requests-page').then((m) => m.AdminRequestsPage),
      },
      {
        path: 'reports',
        title: 'Reports · Admin',
        loadComponent: () => import('./admin-reports-page').then((m) => m.AdminReportsPage),
      },
      {
        path: 'inquiries',
        title: 'Inquiries · Admin',
        loadComponent: () => import('./admin-inquiries-page').then((m) => m.AdminInquiriesPage),
      },
      {
        path: 'catalog',
        title: 'Categories & towns · Admin',
        loadComponent: () => import('./admin-catalog-page').then((m) => m.AdminCatalogPage),
      },
      {
        path: 'logs',
        title: 'Audit log · Admin',
        loadComponent: () => import('./admin-logs-page').then((m) => m.AdminLogsPage),
      },
    ],
  },
];
