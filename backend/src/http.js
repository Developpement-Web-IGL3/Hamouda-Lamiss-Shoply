/** Mini-framework HTTP : erreurs typées, routeur avec contrôle d'accès déclaratif, lecture JSON. */

export class HttpError extends Error {
  constructor(status, message, errors) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

export const ok = body => ({ status: 200, body });
export const created = body => ({ status: 201, body });
export const noContent = () => ({ status: 204 });

const MAX_BODY_BYTES = 100 * 1024;

export async function readJson(req) {
  if (req.method === 'GET' || req.method === 'DELETE' || req.method === 'HEAD') return undefined;
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) throw new HttpError(413, 'Corps de requête trop volumineux (100 Ko maximum).');
    chunks.push(chunk);
  }
  if (!size) return {};
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw new HttpError(400, 'Le corps de la requête n\'est pas un JSON valide.');
  }
}

/**
 * Routeur minimal. Chaque route déclare son niveau d'accès :
 *   auth: false    → public
 *   auth: 'user'   → jeton valide requis
 *   auth: 'admin'  → jeton valide + rôle admin
 */
export class Router {
  #routes = [];

  add(method, pattern, auth, handler) {
    const keys = [];
    const regex = new RegExp('^' + pattern.replace(/\{(\w+)\}/g, (_, k) => { keys.push(k); return '([^/]+)'; }) + '/?$');
    this.#routes.push({ method, regex, keys, auth, handler });
  }

  get(p, a, h) { this.add('GET', p, a, h); }
  post(p, a, h) { this.add('POST', p, a, h); }
  put(p, a, h) { this.add('PUT', p, a, h); }
  patch(p, a, h) { this.add('PATCH', p, a, h); }
  delete(p, a, h) { this.add('DELETE', p, a, h); }

  /** @returns {{route, params} | {methodNotAllowed: true} | null} */
  match(method, path) {
    let pathFound = false;
    for (const route of this.#routes) {
      const m = route.regex.exec(path);
      if (!m) continue;
      pathFound = true;
      if (route.method !== method) continue;
      const params = {};
      route.keys.forEach((k, i) => { params[k] = decodeURIComponent(m[i + 1]); });
      return { route, params };
    }
    return pathFound ? { methodNotAllowed: true } : null;
  }
}

/** Convertit un paramètre de chemin en entier positif, sinon 400. */
export function intParam(value, name = 'id') {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1) throw new HttpError(400, `Paramètre « ${name} » invalide.`);
  return n;
}
