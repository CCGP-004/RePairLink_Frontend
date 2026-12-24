import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  ActivatedRouteSnapshot,
  IsActiveMatchOptions,
  NavigationEnd,
  Router,
  RouterLink,
  RouterLinkActive,
  RouterOutlet,
} from '@angular/router';
import { filter } from 'rxjs';

import { AuthService } from './core/services/auth.service';
import { NotificationService } from './core/services/notification.service';
import { RealtimeService } from './core/services/realtime.service';

/**
 * Three shells, as in the wireframes:
 * - bare:   login / register (full-screen split page, no navbar)
 * - site:   guests and customers (white top navbar; bottom tab bar on mobile for customers)
 * - portal: providers and admins (dark sidebar)
 */
type Shell = 'bare' | 'site' | 'portal';

interface PortalLink {
  label: string;
  path: string;
  query?: Record<string, string>;
  match: IsActiveMatchOptions;
  showUnread?: boolean;
}

const SECTION: IsActiveMatchOptions = { paths: 'subset', queryParams: 'ignored', fragment: 'ignored', matrixParams: 'ignored' };
const EXACT: IsActiveMatchOptions = { paths: 'exact', queryParams: 'ignored', fragment: 'ignored', matrixParams: 'ignored' };
const WITH_QUERY: IsActiveMatchOptions = { paths: 'exact', queryParams: 'exact', fragment: 'ignored', matrixParams: 'ignored' };

const PROVIDER_LINKS: PortalLink[] = [
  { label: 'Dashboard', path: '/provider/dashboard', match: SECTION },
  { label: 'Incoming Requests', path: '/requests', query: { status: 'pending' }, match: WITH_QUERY },
  { label: 'Active Jobs', path: '/requests', query: { status: 'accepted' }, match: WITH_QUERY },
  { label: 'All Requests', path: '/requests', match: WITH_QUERY },
  { label: 'Services & Pricing', path: '/provider/services', match: SECTION },
  { label: 'Reviews', path: '/provider/reviews', match: SECTION },
  { label: 'Notifications', path: '/account/notifications', match: SECTION, showUnread: true },
  { label: 'Profile', path: '/provider/profile', match: SECTION },
];

const ADMIN_LINKS: PortalLink[] = [
  { label: 'Dashboard', path: '/admin', match: EXACT },
  { label: 'Users', path: '/admin/users', match: SECTION },
  { label: 'Providers', path: '/admin/providers', match: SECTION },
  { label: 'Reports', path: '/admin/reports', match: SECTION },
  { label: 'Inquiries', path: '/admin/inquiries', match: SECTION },
  { label: 'Requests', path: '/admin/requests', match: SECTION },
  { label: 'Categories & Towns', path: '/admin/catalog', match: SECTION },
  { label: 'Activity Log', path: '/admin/logs', match: SECTION },
];

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.html',
})
export class App {
  protected readonly auth = inject(AuthService);
  protected readonly notifications = inject(NotificationService);
  private readonly router = inject(Router);

  protected readonly menuOpen = signal(false);
  protected readonly year = new Date().getFullYear();
  private readonly bareRoute = signal(false);

  protected readonly shell = computed<Shell>(() => {
    if (this.bareRoute()) return 'bare';
    const role = this.auth.role();
    return role === 'provider' || role === 'admin' ? 'portal' : 'site';
  });
  protected readonly portalLinks = computed(() => (this.auth.role() === 'admin' ? ADMIN_LINKS : PROVIDER_LINKS));
  protected readonly portalName = computed(() => (this.auth.role() === 'admin' ? 'Admin portal' : 'Provider portal'));
  protected readonly isCustomer = computed(() => this.auth.role() === 'customer');

  constructor() {
    // Starting the realtime service opens the WebSocket whenever someone is logged in.
    inject(RealtimeService);

    this.router.events
      .pipe(
        filter((e) => e instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe(() => {
        this.menuOpen.set(false);
        this.bareRoute.set(this.deepestData(this.router.routerState.snapshot.root)['bare'] === true);
      });
  }

  protected logout(): void {
    this.auth.logout();
    void this.router.navigateByUrl('/');
  }

  private deepestData(route: ActivatedRouteSnapshot): Record<string, unknown> {
    let current = route;
    while (current.firstChild) current = current.firstChild;
    return current.data;
  }
}
