import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createApp } from '../src/app.js';
import { loadConfig } from '../src/config.js';
import { openDatabase } from '../src/db.js';
import { hashPassword, signToken, verifyPassword, verifyToken } from '../src/security.js';

let server, base, db;
const config = loadConfig({ DB_PATH: ':memory:', JWT_SECRET: 'test-secret', LOGIN_MAX_FAILURES: '3' });

async function call(method, path, { body, token } = {}) {
  const res = await fetch(base + path, {
    method,
    headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined
  });
  const text = await res.text();
  return { status: res.status, body: text ? JSON.parse(text) : undefined, headers: res.headers };
}

const login = async (email, password) => (await call('POST', '/api/auth/login', { body: { email, password } })).body.token;
const newClient = async (email = 'sami@test.tn') =>
  (await call('POST', '/api/auth/register', { body: { nom: 'Ben', prenom: 'Sami', email, password: 'secret1', telephone: 22123456 } })).body;

before(async () => {
  db = openDatabase(config);
  server = createServer(createApp({ db, config }));
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => { server.close(); db.close(); });

describe('sécurité (unitaires)', () => {
  it('hache les mots de passe avec un sel et les vérifie', () => {
    const a = hashPassword('abc123'), b = hashPassword('abc123');
    assert.notEqual(a, b);
    assert.ok(verifyPassword('abc123', a));
    assert.ok(!verifyPassword('autre', a));
  });
  it('signe et vérifie un JWT, rejette falsification et expiration', () => {
    const t = signToken({ sub: 1 }, 's', 60);
    assert.equal(verifyToken(t, 's').sub, 1);
    assert.equal(verifyToken(t, 'autre-secret'), null);
    const [h, , sig] = t.split('.');
    const forged = `${h}.${Buffer.from(JSON.stringify({ sub: 1, role: 'admin', exp: 9999999999 })).toString('base64url')}.${sig}`;
    assert.equal(verifyToken(forged, 's'), null);
    assert.equal(verifyToken(signToken({ sub: 1 }, 's', -10), 's'), null);
  });
});

describe('système et documentation', () => {
  it('GET /api/health', async () => {
    const r = await call('GET', '/api/health');
    assert.equal(r.status, 200);
    assert.equal(r.body.status, 'ok');
  });
  it('sert la spécification OpenAPI et la page Swagger UI', async () => {
    const spec = await call('GET', '/openapi.json');
    assert.equal(spec.body.openapi, '3.0.3');
    assert.ok(spec.body.paths['/api/products/{id}'].delete);
    const page = await fetch(base + '/swagger');
    assert.equal(page.status, 200);
    assert.match(await page.text(), /SwaggerUIBundle/);
  });
  it('chaque opération documente description, réponses et corps de requête', () => {
    return call('GET', '/openapi.json').then(({ body }) => {
      for (const [path, item] of Object.entries(body.paths)) {
        for (const [method, op] of Object.entries(item)) {
          if (method === 'parameters') continue;
          assert.ok(op.summary && op.description, `${method} ${path} : summary/description manquants`);
          assert.ok(Object.keys(op.responses).length >= 1, `${method} ${path} : réponses manquantes`);
          if (['post', 'put', 'patch'].includes(method)) assert.ok(op.requestBody, `${method} ${path} : requestBody manquant`);
        }
      }
    });
  });
  it('404 sur route inconnue, 405 sur mauvaise méthode', async () => {
    assert.equal((await call('GET', '/api/nope')).status, 404);
    assert.equal((await call('PATCH', '/api/shops')).status, 405);
  });
});

describe('authentification', () => {
  it('inscrit un client, normalise l\'e-mail et ne renvoie jamais le mot de passe', async () => {
    const r = await call('POST', '/api/auth/register', { body: { nom: 'Ben', prenom: 'Sami', email: 'Sami@Test.TN', password: 'secret1', age: 30 } });
    assert.equal(r.status, 201);
    assert.equal(r.body.user.email, 'sami@test.tn');
    assert.equal(r.body.user.role, 'client');
    assert.ok(r.body.token);
    assert.ok(!JSON.stringify(r.body).includes('secret1') && !('password_hash' in r.body.user));
    const row = db.prepare('SELECT password_hash FROM users WHERE email = ?').get('sami@test.tn');
    assert.ok(row.password_hash.startsWith('scrypt$'));
  });
  it('refuse un e-mail déjà utilisé (409) et des données invalides (400)', async () => {
    assert.equal((await call('POST', '/api/auth/register', { body: { nom: 'X', prenom: 'Y', email: 'sami@test.tn', password: 'secret1' } })).status, 409);
    const bad = await call('POST', '/api/auth/register', { body: { nom: '', prenom: 'Y', email: 'pas-un-email', password: '123' } });
    assert.equal(bad.status, 400);
    assert.deepEqual(bad.body.errors.map(e => e.field).sort(), ['email', 'nom', 'password']);
  });
  it('connecte le compte admin de démonstration', async () => {
    const r = await call('POST', '/api/auth/login', { body: { email: 'admin@shoply.com', password: 'admin123' } });
    assert.equal(r.status, 200);
    assert.equal(r.body.user.role, 'admin');
  });
  it('rejette un mauvais mot de passe (401) puis bloque après 3 échecs (429)', async () => {
    const attempt = () => call('POST', '/api/auth/login', { body: { email: 'bloque@test.tn', password: 'x' } });
    for (let i = 0; i < 3; i++) assert.equal((await attempt()).status, 401);
    assert.equal((await attempt()).status, 429);
  });
  it('GET /me exige un jeton valide', async () => {
    assert.equal((await call('GET', '/api/auth/me')).status, 401);
    assert.equal((await call('GET', '/api/auth/me', { token: 'faux.jeton.ici' })).status, 401);
    const token = await login('sami@test.tn', 'secret1');
    assert.equal((await call('GET', '/api/auth/me', { token })).body.email, 'sami@test.tn');
  });
  it('modifie le profil puis le mot de passe', async () => {
    const token = await login('sami@test.tn', 'secret1');
    const upd = await call('PUT', '/api/auth/me', { token, body: { prenom: 'Samir', age: 31 } });
    assert.equal(upd.body.prenom, 'Samir');
    assert.equal(upd.body.nom, 'Ben');
    assert.equal((await call('PUT', '/api/auth/password', { token, body: { oldPassword: 'faux', newPassword: 'nouveau1' } })).status, 400);
    assert.equal((await call('PUT', '/api/auth/password', { token, body: { oldPassword: 'secret1', newPassword: 'nouveau1' } })).status, 204);
    assert.ok(await login('sami@test.tn', 'nouveau1'));
  });
});

describe('boutiques (CRUD)', () => {
  let admin, client, id;
  before(async () => { admin = await login('admin@shoply.com', 'admin123'); client = (await newClient('client.shop@test.tn')).token; });
  const shop = { nom: 'Nouvelle Boutique', description: 'Test', categorie: 'Mode', image: 'https://exemple.tn/a.jpg', ville: 'Sfax' };

  it('liste publiquement les 5 boutiques de démonstration', async () => {
    const r = await call('GET', '/api/shops');
    assert.equal(r.status, 200);
    assert.equal(r.body.length, 5);
    assert.equal(r.body[0].actif, true);
  });
  it('réserve l\'écriture aux administrateurs', async () => {
    assert.equal((await call('POST', '/api/shops', { body: shop })).status, 401);
    assert.equal((await call('POST', '/api/shops', { body: shop, token: client })).status, 403);
  });
  it('crée, lit, modifie partiellement puis supprime', async () => {
    const c = await call('POST', '/api/shops', { body: shop, token: admin });
    assert.equal(c.status, 201);
    id = c.body.id;
    assert.equal((await call('GET', `/api/shops/${id}`)).body.nom, 'Nouvelle Boutique');
    const u = await call('PUT', `/api/shops/${id}`, { body: { actif: false }, token: admin });
    assert.equal(u.body.actif, false);
    assert.equal(u.body.ville, 'Sfax');
    assert.equal((await call('DELETE', `/api/shops/${id}`, { token: admin })).status, 204);
    assert.equal((await call('GET', `/api/shops/${id}`)).status, 404);
  });
  it('valide les entrées', async () => {
    const r = await call('POST', '/api/shops', { body: { ...shop, image: 'javascript:alert(1)', nom: 'A' }, token: admin });
    assert.equal(r.status, 400);
    assert.ok(r.body.errors.some(e => e.field === 'image'));
    assert.equal((await call('GET', '/api/shops/abc')).status, 400);
  });
  it('refuse de supprimer une boutique qui contient des produits (409)', async () => {
    assert.equal((await call('DELETE', '/api/shops/1', { token: admin })).status, 409);
  });
});

describe('produits (CRUD)', () => {
  let admin, id;
  before(async () => { admin = await login('admin@shoply.com', 'admin123'); });
  const product = { name: 'Veste en lin', description: 'Légère', category: 'Vêtements', price: 89.9, image: 'assets/robe-noire.webp', sizes: ['S', 'M'], shopId: 2 };

  it('liste 15 produits et filtre par boutique, catégorie et recherche', async () => {
    assert.equal((await call('GET', '/api/products')).body.length, 15);
    assert.equal((await call('GET', '/api/products?shopId=5')).body.length, 5);
    assert.equal((await call('GET', '/api/products?category=Chaussures')).body.length, 4);
    assert.equal((await call('GET', '/api/products?q=jean')).body.length, 2);
  });
  it('crée un produit (201) avec tailles par défaut', async () => {
    const c = await call('POST', '/api/products', { body: { ...product, sizes: [] }, token: admin });
    assert.equal(c.status, 201);
    assert.deepEqual(c.body.sizes, ['Unique']);
    id = c.body.id;
  });
  it('ne réattribue jamais l\'identifiant d\'un produit supprimé', async () => {
    assert.equal((await call('DELETE', `/api/products/${id}`, { token: admin })).status, 204);
    const next = await call('POST', '/api/products', { body: product, token: admin });
    assert.ok(next.body.id > id);
    id = next.body.id;
  });
  it('modifie un produit et rejette prix négatif ou boutique inexistante', async () => {
    const u = await call('PUT', `/api/products/${id}`, { body: { price: 99 }, token: admin });
    assert.equal(u.body.price, 99);
    assert.equal(u.body.name, 'Veste en lin');
    assert.equal((await call('PUT', `/api/products/${id}`, { body: { price: -5 }, token: admin })).status, 400);
    assert.equal((await call('POST', '/api/products', { body: { ...product, shopId: 999 }, token: admin })).status, 400);
  });
  it('404 sur un produit inexistant', async () => {
    assert.equal((await call('GET', '/api/products/9999')).status, 404);
    assert.equal((await call('DELETE', '/api/products/9999', { token: admin })).status, 404);
  });
});

describe('commandes', () => {
  let admin, a, b;
  const livraison = { nom: 'Sami Ben', adresse: '1 rue X', ville: 'Tunis', telephone: '22123456' };
  const order = (articles = [{ productId: 1, taille: 'M', qte: 2 }]) => ({ articles, livraison, mode: 'livraison' });
  before(async () => {
    admin = await login('admin@shoply.com', 'admin123');
    a = (await newClient('a.cmd@test.tn')).token;
    b = (await newClient('b.cmd@test.tn')).token;
  });

  it('exige une authentification', async () => {
    assert.equal((await call('POST', '/api/orders', { body: order() })).status, 401);
  });
  it('calcule le total à partir du prix en base et conserve une copie du produit', async () => {
    const r = await call('POST', '/api/orders', { body: { ...order(), total: 1 }, token: a });
    assert.equal(r.status, 201);
    assert.equal(r.body.total, 70);
    assert.equal(r.body.statut, 'Confirmée');
    assert.equal(r.body.articles[0].product.name, 'T-shirt blanc');
    assert.equal(r.body.userEmail, 'a.cmd@test.tn');
    assert.match(r.body.id, /^CMD-/);
  });
  it('rejette taille inconnue, quantité hors bornes et produit inexistant', async () => {
    const r = await call('POST', '/api/orders', { body: order([{ productId: 1, taille: 'ZZ', qte: 1 }, { productId: 999, taille: 'M', qte: 1 }]), token: a });
    assert.equal(r.status, 400);
    assert.equal(r.body.errors.length, 2);
    assert.equal((await call('POST', '/api/orders', { body: order([{ productId: 1, taille: 'M', qte: 11 }]), token: a })).status, 400);
    assert.equal((await call('POST', '/api/orders', { body: order([]), token: a })).status, 400);
  });
  it('un client ne voit que ses commandes ; l\'admin voit tout', async () => {
    await call('POST', '/api/orders', { body: order(), token: b });
    const mine = await call('GET', '/api/orders', { token: a });
    assert.ok(mine.body.length >= 1 && mine.body.every(o => o.userEmail === 'a.cmd@test.tn'));
    const all = await call('GET', '/api/orders', { token: admin });
    assert.ok(new Set(all.body.map(o => o.userEmail)).size >= 2);
    const theirs = (await call('GET', '/api/orders', { token: b })).body[0];
    assert.equal((await call('GET', `/api/orders/${theirs.id}`, { token: a })).status, 404);
  });
  it('un client peut annuler sa commande confirmée mais rien d\'autre', async () => {
    const o = (await call('POST', '/api/orders', { body: order(), token: a })).body;
    assert.equal((await call('PATCH', `/api/orders/${o.id}/status`, { body: { statut: 'Livrée' }, token: a })).status, 403);
    assert.equal((await call('PATCH', `/api/orders/${o.id}/status`, { body: { statut: 'Annulée' }, token: b })).status, 404);
    assert.equal((await call('PATCH', `/api/orders/${o.id}/status`, { body: { statut: 'Annulée' }, token: a })).body.statut, 'Annulée');
    assert.equal((await call('PATCH', `/api/orders/${o.id}/status`, { body: { statut: 'Annulée' }, token: a })).status, 409);
  });
  it('l\'admin change le statut et supprime ; statut invalide refusé', async () => {
    const o = (await call('POST', '/api/orders', { body: order(), token: a })).body;
    assert.equal((await call('PATCH', `/api/orders/${o.id}/status`, { body: { statut: 'Expédiée' }, token: admin })).body.statut, 'Expédiée');
    assert.equal((await call('PATCH', `/api/orders/${o.id}/status`, { body: { statut: 'Perdue' }, token: admin })).status, 400);
    assert.equal((await call('DELETE', `/api/orders/${o.id}`, { token: a })).status, 403);
    assert.equal((await call('DELETE', `/api/orders/${o.id}`, { token: admin })).status, 204);
  });
  it('la suppression d\'un produit ne casse pas l\'historique', async () => {
    const p = (await call('POST', '/api/products', { body: { name: 'Éphémère', category: 'Test', price: 10, image: 'assets/x.png', shopId: 1, sizes: ['Unique'] }, token: admin })).body;
    const o = (await call('POST', '/api/orders', { body: order([{ productId: p.id, taille: 'Unique', qte: 1 }]), token: a })).body;
    await call('DELETE', `/api/products/${p.id}`, { token: admin });
    assert.equal((await call('GET', `/api/orders/${o.id}`, { token: a })).body.articles[0].product.name, 'Éphémère');
  });
  it('refuse de commander un produit dont la boutique est désactivée', async () => {
    await call('PUT', '/api/shops/3', { body: { actif: false }, token: admin });
    const r = await call('POST', '/api/orders', { body: order([{ productId: 6, taille: '38', qte: 1 }]), token: a });
    assert.equal(r.status, 400);
    await call('PUT', '/api/shops/3', { body: { actif: true }, token: admin });
  });
});

describe('robustesse', () => {
  it('JSON invalide → 400, corps trop gros → 413', async () => {
    const bad = await fetch(base + '/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{oups' });
    assert.equal(bad.status, 400);
    const big = await fetch(base + '/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ x: 'a'.repeat(200_000) }) });
    assert.equal(big.status, 413);
  });
  it('en-têtes CORS et préflight', async () => {
    const r = await fetch(base + '/api/shops', { method: 'OPTIONS' });
    assert.equal(r.status, 204);
    assert.equal(r.headers.get('access-control-allow-origin'), 'http://localhost:4200');
  });
  it('un jeton valide d\'un utilisateur supprimé est refusé', async () => {
    const { token, user } = await newClient('ephemere@test.tn');
    db.prepare('DELETE FROM users WHERE id = ?').run(user.id);
    assert.equal((await call('GET', '/api/auth/me', { token })).status, 401);
  });
});
