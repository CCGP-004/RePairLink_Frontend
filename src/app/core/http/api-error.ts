import { HttpErrorResponse } from '@angular/common/http';

interface ValidationIssue {
  loc?: (string | number)[];
  msg?: string;
}

/**
 * Turn an API error into one readable sentence.
 * FastAPI sends {"detail": "text"} for most errors and
 * {"detail": [{loc, msg}, ...]} for validation errors (422).
 */
export function apiErrorMessage(error: unknown): string {
  if (!(error instanceof HttpErrorResponse)) {
    return error instanceof Error ? error.message : 'Something went wrong.';
  }
  if (error.status === 0) {
    return 'Cannot reach the server. Check your connection and that the API is running.';
  }
  const detail: unknown = error.error?.detail;
  if (typeof detail === 'string') {
    return detail;
  }
  if (Array.isArray(detail)) {
    return (detail as ValidationIssue[])
      .map((issue) => {
        const field = (issue.loc ?? []).filter((part) => part !== 'body' && part !== 'query').join('.');
        const message = (issue.msg ?? 'is invalid').replace(/^Value error, /, '');
        return field ? `${field.replace(/_/g, ' ')}: ${message}` : message;
      })
      .join(' ');
  }
  return `Request failed (${error.status}).`;
}
