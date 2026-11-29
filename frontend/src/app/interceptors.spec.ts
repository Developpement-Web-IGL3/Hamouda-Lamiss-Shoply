import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { AuthService } from './auth.service';
import { ToastService } from './toast.service';
import { authInterceptor, errorInterceptor } from './interceptors';
import { loginAs } from './testing/fixtures';

describe('HTTP interceptors', () => {
  let client: HttpClient;
  let http: HttpTestingController;

  const setup = (logged: boolean) => {
    localStorage.clear();
    if (logged) loginAs();
    TestBed.configureTestingModule({
      imports: [RouterTestingModule],
      providers: [provideHttpClient(withInterceptors([authInterceptor, errorInterceptor])), provideHttpClientTesting()]
    });
    client = TestBed.inject(HttpClient);
    http = TestBed.inject(HttpTestingController);
  };

  afterEach(() => http.verify());

  it('adds the bearer token to API requests only', () => {
    setup(true);
    client.get('/api/products').subscribe();
    expect(http.expectOne('/api/products').request.headers.get('Authorization')).toBe('Bearer jeton-test');
    client.get('https://exemple.tn/data').subscribe();
    expect(http.expectOne('https://exemple.tn/data').request.headers.has('Authorization')).toBeFalse();
  });

  it('sends no Authorization header when signed out', () => {
    setup(false);
    client.get('/api/products').subscribe();
    expect(http.expectOne('/api/products').request.headers.has('Authorization')).toBeFalse();
  });

  it('logs out and redirects to /login on 401 for a protected route', () => {
    setup(true);
    const navigate = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    let status = 0;
    client.get('/api/orders').subscribe({ error: e => status = e.status });
    http.expectOne('/api/orders').flush({ message: 'Authentification requise.' }, { status: 401, statusText: 'Unauthorized' });
    expect(status).toBe(401);
    expect(TestBed.inject(AuthService).isLoggedIn()).toBeFalse();
    expect(navigate).toHaveBeenCalled();
    expect(TestBed.inject(ToastService).toasts().length).toBe(1);
  });

  it('keeps the session when a login attempt returns 401', () => {
    setup(true);
    client.post('/api/auth/login', {}).subscribe({ error: () => undefined });
    http.expectOne('/api/auth/login').flush({ message: 'Incorrect' }, { status: 401, statusText: 'Unauthorized' });
    expect(TestBed.inject(AuthService).isLoggedIn()).toBeTrue();
  });

  it('shows one notification for server errors and leaves business errors to the caller', () => {
    setup(false);
    const toasts = TestBed.inject(ToastService);
    client.get('/api/products').subscribe({ error: () => undefined });
    http.expectOne('/api/products').flush({}, { status: 404, statusText: 'Not Found' });
    expect(toasts.toasts().length).toBe(0);
    client.get('/api/shops').subscribe({ error: () => undefined });
    http.expectOne('/api/shops').flush({}, { status: 500, statusText: 'Server Error' });
    expect(toasts.toasts().length).toBe(1);
  });
});
