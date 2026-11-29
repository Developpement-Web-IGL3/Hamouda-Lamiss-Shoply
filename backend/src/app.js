import { HttpError, Router, readJson } from './http.js';
import { verifyToken } from './security.js';
import { toUser } from './db.js';
import { openapi } from './openapi.js';
import { createSwagger } from './swagger.js';
import { authRoutes } from './routes/auth.js';
import { shopRoutes } from './routes/shops.js';
import { productRoutes } from './routes/products.js';
import { orderRoutes } from './routes/orders.js';
import { ok } from './http.js';

/** Assemble le routeur, la sécurité et retourne le gestionnaire HTTP `(req, res) => Promise<void>`. */
export function createApp({ db, config }) {
  const router = new Router();
  const deps = { db, config };
  router.get('/api/health', false, () => { db.prepare('SELECT 1').get(); return ok({ status: 'ok' }); });
  authRoutes(router, deps);
  shopRoutes(router, deps);
  productRoutes(router, deps);
  orderRoutes(router, deps);
  const swagger = createSwagger();

  /** Identifie l'appelant à partir de l'en-tête Authorization (relu en base : rôle toujours à jour). */
  function authenticate(req) {
    const header = req.headers.authorization ?? '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    const payload = token ? verifyToken(token, config.jwtSecret) : null;
    const row = payload ? db.prepare('SELECT * FROM users WHERE id = ?').get(payload.sub) : null;
    return row ?? null;
  }

  const send = (res, status, body) => {
    if (body === undefined) { res.writeHead(status); return res.end(); }
    const data = JSON.stringify(body);
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Content-Length': Buffer.byteLength(data) });
    res.end(data);
  };

  return async function handle(req, res) {
    res.setHeader('Access-Control-Allow-Origin', config.corsOrigin);
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
    res.setHeader('Vary', 'Origin');
    res.setHeader('X-Content-Type-Options', 'nosniff');

    try {
      if (req.method === 'OPTIONS') return send(res, 204);
      const url = new URL(req.url, 'http://localhost');
      const path = url.pathname;

      // ----- Documentation -----
      if (req.method === 'GET') {
        if (path === '/openapi.json') return send(res, 200, openapi);
        if (path === '/api-docs' || path === '/api-docs/') { res.writeHead(302, { Location: '/swagger' }); return res.end(); }
        if (path === '/swagger' || path === '/swagger/') {
          res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
          return res.end(swagger.page);
        }
        if (path.startsWith('/swagger/assets/') && swagger.serveAsset(path.slice('/swagger/assets/'.length), res)) return;
        if (path === '/') return send(res, 200, { name: 'Shoply API', docs: '/swagger', openapi: '/openapi.json' });
      }

      // ----- API -----
      const found = router.match(req.method, path);
      if (!found) throw new HttpError(404, 'Route introuvable.');
      if (found.methodNotAllowed) throw new HttpError(405, 'Méthode non autorisée.');
      const { route, params } = found;

      const userRow = route.auth ? authenticate(req) : null;
      if (route.auth && !userRow) throw new HttpError(401, 'Authentification requise.');
      if (route.auth === 'admin' && userRow.role !== 'admin') throw new HttpError(403, 'Accès réservé aux administrateurs.');

      const ctx = {
        params, query: Object.fromEntries(url.searchParams), body: await readJson(req),
        ip: req.socket.remoteAddress ?? 'unknown', userRow, user: userRow ? toUser(userRow) : null
      };
      const result = await route.handler(ctx);
      send(res, result.status, result.body);
    } catch (e) {
      if (e instanceof HttpError) {
        if (e.status === 413) res.setHeader('Connection', 'close'); // corps non lu : on ne réutilise pas la connexion
        send(res, e.status, { message: e.message, ...(e.errors ? { errors: e.errors } : {}) });
      } else {
        console.error(e);
        send(res, 500, { message: 'Erreur interne du serveur.' });
      }
    }
  };
}
