import { HttpError, created, noContent, ok } from '../http.js';
import { hashPassword, signToken, verifyPassword } from '../security.js';
import { toUser } from '../db.js';
import { parseLogin, parsePasswordChange, parseProfileUpdate, parseRegister } from '../validators.js';

export function authRoutes(router, { db, config }) {
  const session = userRow => ({
    token: signToken({ sub: userRow.id, role: userRow.role }, config.jwtSecret, config.jwtTtlSeconds),
    user: toUser(userRow)
  });

  // Anti force-brute : échecs de connexion comptés par (IP, e-mail) sur une fenêtre glissante.
  const failures = new Map();
  const keyOf = (ctx, email) => `${ctx.ip}|${email}`;
  const recent = key => (failures.get(key) ?? []).filter(t => Date.now() - t < config.loginWindowMs);

  router.post('/api/auth/register', false, ctx => {
    const data = parseRegister(ctx.body);
    if (db.prepare('SELECT 1 FROM users WHERE email = ?').get(data.email)) {
      throw new HttpError(409, 'Cette adresse e-mail possède déjà un compte.');
    }
    const info = db.prepare(
      'INSERT INTO users (email, nom, prenom, age, telephone, role, password_hash) VALUES (?, ?, ?, ?, ?, \'client\', ?)'
    ).run(data.email, data.nom, data.prenom, data.age ?? null, data.telephone ?? null, hashPassword(data.password));
    return created(session(db.prepare('SELECT * FROM users WHERE id = ?').get(Number(info.lastInsertRowid))));
  });

  router.post('/api/auth/login', false, ctx => {
    const { email, password } = parseLogin(ctx.body);
    const key = keyOf(ctx, email);
    if (recent(key).length >= config.loginMaxFailures) {
      throw new HttpError(429, 'Trop de tentatives. Réessayez dans quelques minutes.');
    }
    const row = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
    if (!row || !verifyPassword(password, row.password_hash)) {
      failures.set(key, [...recent(key), Date.now()]);
      throw new HttpError(401, 'E-mail ou mot de passe incorrect.');
    }
    failures.delete(key);
    return ok(session(row));
  });

  router.get('/api/auth/me', 'user', ctx => ok(toUser(ctx.userRow)));

  router.put('/api/auth/me', 'user', ctx => {
    const patch = parseProfileUpdate(ctx.body);
    const u = ctx.userRow;
    db.prepare('UPDATE users SET nom = ?, prenom = ?, age = ?, telephone = ? WHERE id = ?').run(
      patch.nom ?? u.nom, patch.prenom ?? u.prenom,
      patch.age !== undefined ? patch.age : u.age,
      patch.telephone !== undefined ? patch.telephone : u.telephone, u.id
    );
    return ok(toUser(db.prepare('SELECT * FROM users WHERE id = ?').get(u.id)));
  });

  router.put('/api/auth/password', 'user', ctx => {
    const { oldPassword, newPassword } = parsePasswordChange(ctx.body);
    if (!verifyPassword(oldPassword, ctx.userRow.password_hash)) {
      // 400 et non 401 : le client ne doit pas être déconnecté pour une simple faute de frappe.
      throw new HttpError(400, 'Le mot de passe actuel est incorrect.');
    }
    db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hashPassword(newPassword), ctx.userRow.id);
    return noContent();
  });
}
