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
    { title: 'Tell us what’s wrong', text: 'Pick a service and share your live location, or choose a town like Matale.' },
    { title: 'Choose a professional', text: 'Compare verified providers by distance, rating and price, then request a home or shop visit.' },
    { title: 'Track your repair', text: 'Follow the status in real time, get the provider’s contact once accepted, then rate the job.' },
  ];

  /** Illustration in the hero (example data, not real listings). */
  protected readonly previewProviders = [
    { initials: 'NP', name: 'Nimal Perera', rating: '4.8', km: '3.2', price: 'Rs. 2,000–5,000' },
    { initials: 'KE', name: 'Kandy Electricals', rating: '4.6', km: '5.1', price: 'Rs. 1,500–4,000' },
    { initials: 'SF', name: 'Silva Fixit', rating: '4.5', km: '7.4', price: 'Rs. 2,500–6,000' },
  ];

  constructor() {
    inject(CategoryService)
      .list()
      .subscribe({ next: (list) => this.categories.set(list), error: () => this.categories.set([]) });
  }
}
