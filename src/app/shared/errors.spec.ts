import { HttpErrorResponse } from '@angular/common/http';
import { errorText, fieldErrors } from './errors';

describe('errorText', () => {
  it('reads Laravel validation errors as plain text', () => {
    const e = new HttpErrorResponse({ status: 422, error: { message: 'x', errors: { email: ['Bad email.'] } } });
    expect(errorText(e)).toBe('Bad email.');
    expect(fieldErrors(e)).toEqual({ email: 'Bad email.' });
  });

  it('explains a network failure', () => {
    expect(errorText(new HttpErrorResponse({ status: 0 }))).toContain('Cannot reach');
  });
});
