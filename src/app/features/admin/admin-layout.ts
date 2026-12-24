import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-admin-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-6 md:flex-row">
      <aside class="md:w-56 md:shrink-0">
        <nav class="card flex gap-1 overflow-x-auto p-2 md:flex-col">
          @for (link of links; track link.path) {
            <a
              [routerLink]="link.path"
              routerLinkActive="nav-active"
              [routerLinkActiveOptions]="{ exact: link.exact }"
              class="nav-link whitespace-nowrap"
              >{{ link.label }}</a
            >
          }
        </nav>
      </aside>
      <section class="min-w-0 flex-1">
        <router-outlet />
      </section>
    </div>
  `,
})
export class AdminLayout {
  protected readonly links = [
    { path: '/admin', label: 'Dashboard', exact: true },
    { path: '/admin/providers', label: 'Provider verification', exact: false },
    { path: '/admin/users', label: 'Users', exact: false },
    { path: '/admin/requests', label: 'Requests', exact: false },
    { path: '/admin/reports', label: 'Reports', exact: false },
    { path: '/admin/inquiries', label: 'Inquiries', exact: false },
    { path: '/admin/catalog', label: 'Categories & towns', exact: false },
    { path: '/admin/logs', label: 'Audit log', exact: false },
  ];
}
