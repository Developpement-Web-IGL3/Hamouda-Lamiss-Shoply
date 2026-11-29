import { HttpError } from './http.js';

/** Petit moteur de validation : accumule les erreurs par champ puis lève un 400. */
class Collector {
  errors = [];
  add(field, message) { this.errors.push({ field, message }); }
  done() {
    if (this.errors.length) throw new HttpError(400, 'Données invalides.', this.errors);
  }
}

const isObject = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const str = v => (typeof v === 'string' ? v.trim() : v);

function text(c, body, field, { required = false, min = 0, max = 500, fallback } = {}) {
  const v = str(body[field]);
  if (v === undefined || v === null || v === '') {
    if (required && fallback === undefined) c.add(field, 'Champ obligatoire.');
    return fallback;
  }
  if (typeof v !== 'string') { c.add(field, 'Doit être une chaîne de caractères.'); return fallback; }
  if (v.length < min) c.add(field, `Au moins ${min} caractères.`);
  if (v.length > max) c.add(field, `${max} caractères maximum.`);
  return v;
}

/** Image : URL http(s) ou chemin d'asset local (« assets/… » ou « /assets/… »). */
function image(c, body, field, fallback) {
  const v = text(c, body, field, { required: true, max: 1000, fallback });
  const given = str(body[field]);
  if (given === undefined || given === null || given === '') return v; // valeur existante conservée
  if (v.startsWith('assets/') || v.startsWith('/assets/')) return v;
  try {
    const u = new URL(v);
    if (u.protocol === 'http:' || u.protocol === 'https:') return v;
  } catch { /* invalide */ }
  c.add(field, 'URL http(s) ou chemin « assets/… » attendu.');
  return v;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function parseRegister(body) {
  if (!isObject(body)) throw new HttpError(400, 'Corps JSON attendu.');
  const c = new Collector();
  const email = text(c, body, 'email', { required: true, max: 120 })?.toLowerCase();
  if (email && !EMAIL.test(email)) c.add('email', 'Adresse e-mail invalide.');
  const password = typeof body.password === 'string' ? body.password : '';
  if (password.length < 6) c.add('password', 'Au moins 6 caractères.');
  if (password.length > 200) c.add('password', '200 caractères maximum.');
  const profile = parseProfile(c, body, true);
  c.done();
  return { email, password, ...profile };
}

export function parseProfile(c, body, required) {
  const out = {
    nom: text(c, body, 'nom', { required, max: 60 }),
    prenom: text(c, body, 'prenom', { required, max: 60 })
  };
  if (body.age !== undefined && body.age !== null && body.age !== '') {
    const age = Number(body.age);
    if (!Number.isInteger(age) || age < 5 || age > 120) c.add('age', 'Âge entier entre 5 et 120.');
    out.age = age;
  } else if (body.age !== undefined) out.age = null;
  if (body.telephone !== undefined && body.telephone !== null && body.telephone !== '') {
    const tel = Number(body.telephone);
    if (!Number.isSafeInteger(tel) || tel < 1000000 || tel > 999999999999999) c.add('telephone', 'Numéro de 7 à 15 chiffres.');
    out.telephone = tel;
  } else if (body.telephone !== undefined) out.telephone = null;
  return out;
}

export function parseProfileUpdate(body) {
  if (!isObject(body)) throw new HttpError(400, 'Corps JSON attendu.');
  const c = new Collector();
  const out = parseProfile(c, body, false);
  c.done();
  return out;
}

export function parsePasswordChange(body) {
  if (!isObject(body)) throw new HttpError(400, 'Corps JSON attendu.');
  const c = new Collector();
  if (typeof body.oldPassword !== 'string' || !body.oldPassword) c.add('oldPassword', 'Champ obligatoire.');
  if (typeof body.newPassword !== 'string' || body.newPassword.length < 6) c.add('newPassword', 'Au moins 6 caractères.');
  c.done();
  return { oldPassword: body.oldPassword, newPassword: body.newPassword };
}

export function parseLogin(body) {
  if (!isObject(body) || typeof body.email !== 'string' || typeof body.password !== 'string') {
    throw new HttpError(400, 'E-mail et mot de passe obligatoires.');
  }
  return { email: body.email.trim().toLowerCase(), password: body.password };
}

/** @param existing objet courant pour un PUT (les champs absents conservent leur valeur) */
export function parseShop(body, existing) {
  if (!isObject(body)) throw new HttpError(400, 'Corps JSON attendu.');
  const c = new Collector();
  const e = existing ?? {};
  const shop = {
    nom: text(c, body, 'nom', { required: true, min: 2, max: 80, fallback: e.nom }),
    description: text(c, body, 'description', { max: 600, fallback: e.description ?? '' }) ?? '',
    categorie: text(c, body, 'categorie', { required: true, max: 60, fallback: e.categorie }),
    image: image(c, body, 'image', e.image),
    ville: text(c, body, 'ville', { required: true, max: 60, fallback: e.ville }),
    actif: e.actif ?? true
  };
  if (body.actif !== undefined) {
    if (typeof body.actif !== 'boolean') c.add('actif', 'Booléen attendu.');
    else shop.actif = body.actif;
  }
  c.done();
  return shop;
}

export function parseProduct(body, existing) {
  if (!isObject(body)) throw new HttpError(400, 'Corps JSON attendu.');
  const c = new Collector();
  const e = existing ?? {};
  const product = {
    name: text(c, body, 'name', { required: true, min: 2, max: 80, fallback: e.name }),
    description: text(c, body, 'description', { max: 1000, fallback: e.description ?? '' }) ?? '',
    category: text(c, body, 'category', { required: true, max: 60, fallback: e.category }),
    image: image(c, body, 'image', e.image),
    price: e.price,
    sizes: e.sizes ?? ['Unique'],
    shopId: e.shopId
  };
  if (body.price !== undefined || e.price === undefined) {
    const price = Number(body.price);
    if (!Number.isFinite(price) || price <= 0 || price > 1_000_000) c.add('price', 'Prix strictement positif attendu.');
    else product.price = Math.round(price * 100) / 100;
  }
  if (body.sizes !== undefined) {
    if (!Array.isArray(body.sizes) || body.sizes.some(s => typeof s !== 'string' || !s.trim() || s.length > 20) || body.sizes.length > 20) {
      c.add('sizes', 'Liste de 20 tailles maximum (textes non vides).');
    } else product.sizes = body.sizes.length ? [...new Set(body.sizes.map(s => s.trim()))] : ['Unique'];
  }
  if (body.shopId !== undefined || e.shopId === undefined) {
    const shopId = Number(body.shopId);
    if (!Number.isInteger(shopId) || shopId < 1) c.add('shopId', 'Identifiant de boutique invalide.');
    else product.shopId = shopId;
  }
  c.done();
  return product;
}

export const ORDER_STATUSES = ['Confirmée', 'Expédiée', 'Livrée', 'Annulée'];
export const QTE_MAX = 10;

export function parseOrder(body) {
  if (!isObject(body)) throw new HttpError(400, 'Corps JSON attendu.');
  const c = new Collector();
  const items = [];
  if (!Array.isArray(body.articles) || !body.articles.length) c.add('articles', 'Au moins un article est requis.');
  else if (body.articles.length > 50) c.add('articles', '50 articles maximum.');
  else body.articles.forEach((a, i) => {
    const productId = Number(a?.productId);
    const qte = Number(a?.qte);
    if (!Number.isInteger(productId) || productId < 1) c.add(`articles[${i}].productId`, 'Identifiant produit invalide.');
    if (typeof a?.taille !== 'string' || !a.taille.trim()) c.add(`articles[${i}].taille`, 'Taille obligatoire.');
    if (!Number.isInteger(qte) || qte < 1 || qte > QTE_MAX) c.add(`articles[${i}].qte`, `Quantité entre 1 et ${QTE_MAX}.`);
    items.push({ productId, taille: String(a?.taille ?? '').trim(), qte });
  });
  const mode = body.mode ?? 'livraison';
  if (mode !== 'livraison' && mode !== 'carte') c.add('mode', '« livraison » ou « carte ».');
  const l = isObject(body.livraison) ? body.livraison : {};
  const livraison = {
    nom: text(c, { nom: l.nom }, 'nom', { required: true, max: 120 }),
    adresse: text(c, { adresse: l.adresse }, 'adresse', { required: true, max: 200 }),
    ville: text(c, { ville: l.ville }, 'ville', { required: true, max: 80 }),
    telephone: text(c, { telephone: String(l.telephone ?? '') }, 'telephone', { required: true, max: 30 })
  };
  c.done();
  return { items, mode, livraison };
}

export function parseStatus(body) {
  if (!isObject(body) || !ORDER_STATUSES.includes(body.statut)) {
    throw new HttpError(400, 'Données invalides.', [{ field: 'statut', message: `Valeurs possibles : ${ORDER_STATUSES.join(', ')}.` }]);
  }
  return body.statut;
}
