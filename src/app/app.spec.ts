import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { App } from './app';
import { apiErrorMessage } from './core/http/api-error';
import { toParams } from './core/http/api.config';
import { HttpErrorResponse } from '@angular/common/http';

describe('App', () => {
  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
  });

  it('renders the site navbar with a sign-in link for guests', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('RePairLink');
    expect(text).toContain('Sign in');
    expect(text).toContain('How it works');
    TestBed.inject(HttpTestingController).verify();
  });
});

describe('api helpers', () => {
  it('skips empty query values', () => {
    const params = toParams({ a: 1, b: undefined, c: null, d: '', e: false });
    expect(params.keys()).toEqual(['a', 'e']);
  });

  it('formats FastAPI validation errors', () => {
    const error = new HttpErrorResponse({
      status: 422,
      error: { detail: [{ loc: ['body', 'full_name'], msg: 'String should have at least 2 characters' }] },
    });
    expect(apiErrorMessage(error)).toBe('full name: String should have at least 2 characters');
  });

  it('returns plain error details', () => {
    const error = new HttpErrorResponse({ status: 400, error: { detail: 'Email already registered' } });
    expect(apiErrorMessage(error)).toBe('Email already registered');
  });
});
