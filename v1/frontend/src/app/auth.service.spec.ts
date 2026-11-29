import { TestBed } from '@angular/core/testing';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let auth: AuthService;
  const user = { nom: 'Ben', prenom: 'Sami', age: 30, email: 'Sami@Test.tn', password: 'secret1', telephone: 22123456 };

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
    auth = TestBed.inject(AuthService);
  });

  it('registers, logs the user in and never stores the password in clear', async () => {
    const result = await auth.register(user);
    expect(result.success).toBeTrue();
    expect(auth.currentUser()?.email).toBe('sami@test.tn');
    expect((auth.currentUser() as any).password).toBeUndefined();
    expect(localStorage.getItem('shoply_users')).not.toContain('secret1');
    expect(localStorage.getItem('shoply_current_user')).not.toContain('secret1');
  });

  it('rejects a duplicate e-mail and a wrong password', async () => {
    await auth.register(user);
    auth.logout();
    expect((await auth.register(user)).success).toBeFalse();
    expect((await auth.login('sami@test.tn', 'wrong')).success).toBeFalse();
    expect((await auth.login('SAMI@test.tn', 'secret1')).success).toBeTrue();
  });

  it('knows the demo admin account', async () => {
    expect((await auth.login('admin@shoply.com', 'admin123')).success).toBeTrue();
    expect(auth.isAdmin()).toBeTrue();
  });

  it('gives new accounts the client role and upgrades legacy plain-text accounts on login', async () => {
    localStorage.setItem('shoply_users', JSON.stringify([{ nom: 'Old', prenom: 'User', email: 'old@test.tn', password: 'legacy1' }]));
    TestBed.resetTestingModule();
    const fresh = TestBed.inject(AuthService);
    expect((await fresh.login('old@test.tn', 'legacy1')).success).toBeTrue();
    expect(localStorage.getItem('shoply_users')).not.toContain('legacy1');
    expect(fresh.isAdmin()).toBeFalse();
  });
});
