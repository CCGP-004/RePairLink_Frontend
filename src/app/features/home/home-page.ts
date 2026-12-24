import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { Category } from '../../core/models';
import { AuthService } from '../../core/services/auth.service';
import { CategoryService } from '../../core/services/category.service';

@Component({
  selector: 'app-home-page',
  imports: [RouterLink],
  templateUrl: './home-page.html',
})
export class HomePage {
  protected readonly auth = inject(AuthService);
  protected readonly categories = signal<Category[]>([]);

  protected readonly steps = [
    { title: 'Find', text: 'Use your live location, or pick a town like Matale, to see verified providers near you.' },
    { title: 'Request', text: 'Send a Home Visit or Shop Visit request and describe the problem.' },
    { title: 'Track', text: 'Follow the status in real time, get the provider’s contact once accepted, then rate the job.' },
  ];

  constructor() {
    inject(CategoryService)
      .list()
      .subscribe({ next: (list) => this.categories.set(list), error: () => this.categories.set([]) });
  }
}
