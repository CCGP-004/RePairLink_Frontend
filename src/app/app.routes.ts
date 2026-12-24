import { Routes } from '@angular/router';

import { authGuard, guestGuard, roleGuard } from './core/guards/auth.guards';

/**
 * One app for every role. Each area is lazy-loaded, so customers never download the admin code,
 * and guarded by role. The API enforces the same roles on every endpoint.
 */
export const routes: Routes = [
  {
    path: '',
    title: 'RePairLink',
    loadComponent: () => import('./features/home/home-page').then((m) => m.HomePage),
  },

  // --- auth ---
  {
    path: 'login',
    title: 'Log in · RePairLink',
    data: { bare: true },
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/login-page').then((m) => m.LoginPage),
  },
  {
    path: 'register',
    title: 'Sign up · RePairLink',
    data: { bare: true },
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/register-page').then((m) => m.RegisterPage),
  },

  // --- customer search (C-01) and results (C-02), public ---
  {
    path: 'search',
    title: 'What needs fixing? · RePairLink',
    loadComponent: () => import('./features/providers/search-page').then((m) => m.SearchPage),
  },
  {
    path: 'providers',
    title: 'Find providers · RePairLink',
    loadComponent: () =>
      import('./features/providers/provider-search-page').then((m) => m.ProviderSearchPage),
  },
  {
    path: 'providers/:id',
    title: 'Provider · RePairLink',
    loadComponent: () =>
      import('./features/providers/provider-detail-page').then((m) => m.ProviderDetailPage),
  },

  // --- service requests (customer + provider) ---
  {
    path: 'requests',
    title: 'Requests · RePairLink',
    canActivate: [roleGuard('customer', 'provider')],
    loadComponent: () => import('./features/requests/request-list-page').then((m) => m.RequestListPage),
  },
  {
    path: 'requests/new',
    title: 'New request · RePairLink',
    canActivate: [roleGuard('customer')],
    loadComponent: () => import('./features/requests/new-request-page').then((m) => m.NewRequestPage),
  },
  {
    path: 'requests/:id',
    title: 'Request · RePairLink',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/requests/request-detail-page').then((m) => m.RequestDetailPage),
  },

  // --- provider's own business ---
  {
    path: 'provider',
    canActivate: [roleGuard('provider')],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      {
        path: 'dashboard',
        title: 'Dashboard · RePairLink',
        loadComponent: () =>
          import('./features/provider/provider-dashboard-page').then((m) => m.ProviderDashboardPage),
      },
      {
        path: 'reviews',
        title: 'Reviews · RePairLink',
        loadComponent: () =>
          import('./features/provider/provider-reviews-page').then((m) => m.ProviderReviewsPage),
      },
      {
        path: 'profile',
        title: 'Business profile · RePairLink',
        loadComponent: () =>
          import('./features/provider/provider-profile-page').then((m) => m.ProviderProfilePage),
      },
      {
        path: 'services',
        title: 'My services · RePairLink',
        loadComponent: () =>
          import('./features/provider/provider-services-page').then((m) => m.ProviderServicesPage),
      },
    ],
  },

  // --- account (every logged-in user) ---
  {
    path: 'account',
    canActivate: [authGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'profile' },
      {
        path: 'profile',
        title: 'My account · RePairLink',
        loadComponent: () => import('./features/account/profile-page').then((m) => m.ProfilePage),
      },
      {
        path: 'notifications',
        title: 'Notifications · RePairLink',
        loadComponent: () =>
          import('./features/account/notifications-page').then((m) => m.NotificationsPage),
      },
      {
        path: 'support',
        title: 'Support · RePairLink',
        loadComponent: () => import('./features/account/support-page').then((m) => m.SupportPage),
      },
      {
        path: 'reports',
        title: 'My reports · RePairLink',
        canActivate: [roleGuard('customer')],
        loadComponent: () => import('./features/account/my-reports-page').then((m) => m.MyReportsPage),
      },
    ],
  },

  // --- admin (lazy-loaded area with its own layout) ---
  {
    path: 'admin',
    canActivate: [roleGuard('admin')],
    loadChildren: () => import('./features/admin/admin.routes').then((m) => m.ADMIN_ROUTES),
  },

  {
    path: '**',
    title: 'Not found · RePairLink',
    loadComponent: () => import('./features/not-found-page').then((m) => m.NotFoundPage),
  },
];
