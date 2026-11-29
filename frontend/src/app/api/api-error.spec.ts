import { HttpErrorResponse } from '@angular/common/http';
import { apiMessage } from './api-error';

describe('apiMessage', () => {
  it('returns the message sent by the API, with the first field error', () => {
    const err = new HttpErrorResponse({ status: 400, error: { message: 'Données invalides.', errors: [{ field: 'price', message: 'Prix strictement positif attendu.' }] } });
    expect(apiMessage(err)).toBe('Données invalides. (price : Prix strictement positif attendu.)');
  });

  it('explains a network failure', () => {
    expect(apiMessage(new HttpErrorResponse({ status: 0 }))).toContain('injoignable');
  });

  it('falls back for unknown errors', () => {
    expect(apiMessage(new Error('boom'), 'Oups')).toBe('Oups');
    expect(apiMessage(new HttpErrorResponse({ status: 500, error: 'texte' }), 'Oups')).toBe('Oups');
  });
});
