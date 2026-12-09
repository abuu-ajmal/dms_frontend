import { HttpErrorResponse } from '@angular/common/http';
import { tr } from '../core/i18n.service';

/** Turn an API error into plain text. Never renders HTML from the server. */
export function errorText(err: unknown): string {
  if (err instanceof HttpErrorResponse) {
    if (err.status === 0) return tr('Cannot reach the server. Check your connection.');
    const body = err.error;
    if (body?.errors && typeof body.errors === 'object') {
      const first = Object.values(body.errors as Record<string, string[]>).flat();
      return first.slice(0, 5).join(' ');
    }
    if (err.status === 403) return body?.code ? body.message : tr('You are not allowed to do this.');
    if (err.status === 404) return tr('Not found.');
    // Framework messages for these codes are in English: use our own text.
    if (err.status === 401) return tr('Your session has ended. Please sign in again.');
    if (err.status === 429) return tr('Too many requests. Wait a moment and try again.');
    if (err.status >= 500) return tr('There is a problem on the server. Please try again later.');
    if (typeof body?.message === 'string') return body.message;
  }
  return tr('Something went wrong. Please try again.');
}

/** Field-level validation messages from a 422 response. */
export function fieldErrors(err: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  if (err instanceof HttpErrorResponse && err.status === 422 && err.error?.errors) {
    for (const [k, v] of Object.entries(err.error.errors as Record<string, string[]>)) out[k] = v[0];
  }
  return out;
}
