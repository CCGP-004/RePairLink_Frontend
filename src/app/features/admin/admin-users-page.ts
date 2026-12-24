import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';

import { apiErrorMessage } from '../../core/http/api-error';
import { Page, User, UserRole } from '../../core/models';
import { AdminService } from '../../core/services/admin.service';
import { AuthService } from '../../core/services/auth.service';
import { LabelPipe } from '../../shared/label.pipe';
import { Pager } from '../../shared/pager';

const PAGE_SIZE = 20;

@Component({
  selector: 'app-admin-users-page',
  imports: [DatePipe, LabelPipe, Pager],
  template: `
    <h1 class="page-title">Users</h1>
    <form class="mt-4 flex flex-wrap gap-2" (submit)="$event.preventDefault(); load()">
      <input #q class="input w-60" placeholder="Search name or email" (input)="query.set(q.value)" />
      <select class="input w-auto" aria-label="Role" (change)="setRole($any($event.target).value)">
        <option value="">All roles</option>
        <option value="customer">Customers</option>
        <option value="provider">Providers</option>
        <option value="admin">Admins</option>
      </select>
      <button type="submit" class="btn btn-secondary">Search</button>
    </form>
    @if (error()) {
      <p class="alert-error mt-4">{{ error() }}</p>
    }
    @if (page(); as p) {
      <div class="card mt-4 overflow-x-auto p-0">
        <table class="table">
          <thead>
            <tr><th>Name</th><th>Email</th><th>Phone</th><th>Role</th><th>Joined</th><th class="text-right">Account</th></tr>
          </thead>
          <tbody>
            @for (user of p.items; track user.user_id) {
              <tr [class.opacity-60]="!user.is_active">
                <td class="font-medium">{{ user.full_name }}</td>
                <td>{{ user.email }}</td>
                <td>{{ user.phone }}</td>
                <td>{{ user.role | label }}</td>
                <td>{{ user.created_at | date: 'mediumDate' }}</td>
                <td class="text-right whitespace-nowrap">
                  @if (user.user_id === auth.user()?.user_id) {
                    <span class="text-xs text-neutral-400">You</span>
                  } @else if (user.is_active) {
                    <button type="button" class="btn btn-danger btn-sm" (click)="setActive(user, false)">Deactivate</button>
                  } @else {
                    <button type="button" class="btn btn-success btn-sm" (click)="setActive(user, true)">Activate</button>
                  }
                </td>
              </tr>
            } @empty {
              <tr><td colspan="6" class="py-6 text-center text-neutral-500">No users found.</td></tr>
            }
          </tbody>
        </table>
      </div>
      <app-pager [total]="p.total" [limit]="p.limit" [offset]="offset()" (offsetChange)="load($event)" />
    }
  `,
})
export class AdminUsersPage {
  private readonly admin = inject(AdminService);
  protected readonly auth = inject(AuthService);
  protected readonly page = signal<Page<User> | null>(null);
  protected readonly offset = signal(0);
  protected readonly query = signal('');
  protected readonly role = signal<UserRole | undefined>(undefined);
  protected readonly error = signal('');

  constructor() {
    this.load();
  }

  protected setRole(value: string): void {
    this.role.set((value || undefined) as UserRole | undefined);
    this.load();
  }

  protected load(offset = 0): void {
    this.offset.set(offset);
    this.admin
      .users({ q: this.query().trim() || undefined, role: this.role(), limit: PAGE_SIZE, offset })
      .subscribe({
        next: (page) => this.page.set(page),
        error: (err) => this.error.set(apiErrorMessage(err)),
      });
  }

  protected setActive(user: User, isActive: boolean): void {
    if (!isActive && !confirm(`Deactivate ${user.full_name}? They will be logged out and cannot log in.`)) {
      return;
    }
    this.admin.setUserActive(user.user_id, isActive).subscribe({
      next: () => this.load(this.offset()),
      error: (err) => this.error.set(apiErrorMessage(err)),
    });
  }
}
