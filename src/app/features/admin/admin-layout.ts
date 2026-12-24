import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

/** Content frame for admin pages. The dark sidebar is drawn by the app shell (portal). */
@Component({
  selector: 'app-admin-layout',
  imports: [RouterOutlet],
  template: `
    <div class="px-4 py-6 md:px-8 md:py-8">
      <router-outlet />
    </div>
  `,
})
export class AdminLayout {}
