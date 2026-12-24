import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-admin-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <!-- Dark sidebar, as in the A-01 admin dashboard mock. -->
    <div class="flex min-h-[calc(100vh-4rem)] flex-col md:flex-row">
      <aside class="bg-ink md:w-60 md:shrink-0">
        <p class="hidden px-6 pt-6 pb-2 text-[11px] font-bold tracking-[0.2em] text-neutral-400 uppercase md:block">
          Admin portal
        </p>
        <nav class="flex gap-1 overflow-x-auto p-2 md:flex-col md:px-3">
          @for (link of links; track link.path) {
            <a
              [routerLink]="link.path"
              routerLinkActive="!bg-ink-soft !text-white !border-l-brand-600"
              [routerLinkActiveOptions]="{ exact: link.exact }"
              class="border-l-2 border-l-transparent px-3 py-2 text-sm whitespace-nowrap text-neutral-300 hover:text-white"
              >{{ link.label }}</a
            >
          }
        </nav>
      </aside>
      <section class="min-w-0 flex-1 px-4 py-6 md:px-8">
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
