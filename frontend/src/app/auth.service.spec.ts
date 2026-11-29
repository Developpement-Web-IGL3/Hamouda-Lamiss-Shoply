import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { AuthService } from './auth.service';
import { ADMIN, CLIENT, loginAs } from './testing/fixtures';

describe('AuthService', () => {
  let auth: AuthService;
  let http: HttpTestingController;
  const newUser = { nom: 'Ben', prenom: 'Sami', age: 30, email: 'Sami@Test.tn', password: 'secret1', telephone: 22123456 };

  const setup = () => {
    TestBed.configureTestingModule({ imports: [HttpClientTestingModule] });
    auth = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
  };

  beforeEach(() => localStorage.clear());
  afterEach(() => http.verify());

  it('logs in through the API, normalises the e-mail and keeps the session (token, no password)', async () => {
    setup();
    const pending = auth.login(' Sami@Test.tn ', 'secret1');
    const req = http.expectOne('/api/auth/login');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ email: 'sami@test.tn', password: 'secret1' });
    req.flush({ token: 'abc.def.ghi', user: CLIENT });

    expect((await pending).success).toBeTrue();
    expect(auth.currentUser()?.email).toBe('sami@test.tn');
    expect(auth.token()).toBe('abc.def.ghi');
    expect(auth.isAdmin()).toBeFalse();
    expect(localStorage.getItem('shoply_session')).not.toContain('secret1');
  });

  it('returns the API error message when the credentials are wrong', async () => {
    setup();
    const pending = auth.login('sami@test.tn', 'mauvais');
    http.expectOne('/api/auth/login').flush({ message: 'E-mail ou mot de passe incorrect.' }, { status: 401, statusText: 'Unauthorized' });
    const result = await pending;
    expect(result.success).toBeFalse();
    expect(result.message).toBe('E-mail ou mot de passe incorrect.');
    expect(auth.isLoggedIn()).toBeFalse();
  });

  it('registers a new account and logs the user in', async () => {
    setup();
    const pending = auth.register(newUser);
    const req = http.expectOne('/api/auth/register');
    expect(req.request.body.email).toBe('sami@test.tn');
    req.flush({ token: 't', user: CLIENT }, { status: 201, statusText: 'Created' });
    expect((await pending).success).toBeTrue();
    expect(auth.isLoggedIn()).toBeTrue();
  });

  it('reports a duplicate e-mail (409) without logging in', async () => {
    setup();
    const pending = auth.register(newUser);
    http.expectOne('/api/auth/register').flush({ message: 'Cette adresse e-mail possède déjà un compte.' }, { status: 409, statusText: 'Conflict' });
    expect((await pending).success).toBeFalse();
    expect(auth.isLoggedIn()).toBeFalse();
  });

  it('knows the administrator role and clears the session on logout', async () => {
    setup();
    const pending = auth.login('admin@shoply.com', 'admin123');
    http.expectOne('/api/auth/login').flush({ token: 't', user: ADMIN });
    await pending;
    expect(auth.isAdmin()).toBeTrue();
    auth.logout();
    expect(auth.isLoggedIn()).toBeFalse();
    expect(auth.token()).toBeNull();
  });

  it('restores a stored session and refreshes the profile from GET /auth/me', () => {
    loginAs(CLIENT);
    setup();
    expect(auth.isLoggedIn()).toBeTrue();
    auth.refresh();
    http.expectOne('/api/auth/me').flush({ ...CLIENT, role: 'admin' });
    expect(auth.isAdmin()).toBeTrue();
  });

  it('updates the profile and changes the password through the API', async () => {
    loginAs(CLIENT);
    setup();
    const update = auth.updateProfile({ prenom: 'Samir' });
    const put = http.expectOne('/api/auth/me');
    expect(put.request.method).toBe('PUT');
    put.flush({ ...CLIENT, prenom: 'Samir' });
    expect((await update).success).toBeTrue();
    expect(auth.currentUser()?.prenom).toBe('Samir');

    const change = auth.changePassword('ancien', 'nouveau1');
    http.expectOne('/api/auth/password').flush(null, { status: 204, statusText: 'No Content' });
    expect((await change).success).toBeTrue();
  });

  it('ignores a corrupted stored session', () => {
    localStorage.setItem('shoply_session', '{"token":42}');
    setup();
    expect(auth.isLoggedIn()).toBeFalse();
  });
});
