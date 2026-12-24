import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

/** Dark left panel of the login / register pages (S-02, S-03). Hidden on mobile. */
@Component({
  selector: 'app-auth-aside',
  imports: [RouterLink],
  host: { class: 'hidden flex-col justify-between bg-ink p-10 text-white lg:flex' },
  template: `
    <div>
      <a routerLink="/" class="logo text-white">RePair<span class="text-brand-600">Link</span></a>
      <p class="mt-8 max-w-sm text-2xl leading-snug font-medium">Trusted local repairs, when you need them.</p>
    </div>

    <!-- Service preview: how a tracked request looks -->
    <div class="max-w-sm border border-ink-soft bg-ink-soft/60 p-5 text-sm" aria-hidden="true">
      <p class="caption text-neutral-400">Request #RPL 2048</p>
      <p class="mt-1 font-semibold">AC not cooling properly</p>
      <p class="mt-0.5 text-neutral-400">AC Technician · Home visit</p>
      <div class="mt-4 flex items-center justify-between border-t border-ink pt-4">
        <span>
          <span class="block font-medium">Nimal Perera</span>
          <span class="text-xs text-neutral-400">★★★★★ 4.8 · 3.2 km away</span>
        </span>
        <span class="tag tag-accent bg-transparent">Accepted</span>
      </div>
    </div>
  `,
})
export class AuthAside {}
