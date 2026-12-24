import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-not-found-page',
  imports: [RouterLink],
  template: `
    <div class="page text-center">
      <h1 class="page-title">Page not found</h1>
      <p class="mt-2 text-neutral-600">The page you are looking for does not exist.</p>
      <a routerLink="/" class="btn btn-primary mt-6">Go home</a>
    </div>
  `,
})
export class NotFoundPage {}
