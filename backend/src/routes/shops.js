import { HttpError, created, intParam, noContent, ok } from '../http.js';
import { toShop } from '../db.js';
import { parseShop } from '../validators.js';

export function shopRoutes(router, { db }) {
  const find = id => {
    const row = db.prepare('SELECT * FROM shops WHERE id = ?').get(intParam(id));
    if (!row) throw new HttpError(404, 'Boutique introuvable.');
    return row;
  };

  router.get('/api/shops', false, () => ok(db.prepare('SELECT * FROM shops ORDER BY id').all().map(toShop)));

  router.get('/api/shops/{id}', false, ctx => ok(toShop(find(ctx.params.id))));

  router.post('/api/shops', 'admin', ctx => {
    const s = parseShop(ctx.body);
    const info = db.prepare('INSERT INTO shops (nom, description, categorie, image, ville, actif) VALUES (?, ?, ?, ?, ?, ?)')
      .run(s.nom, s.description, s.categorie, s.image, s.ville, s.actif ? 1 : 0);
    return created(toShop(find(Number(info.lastInsertRowid))));
  });

  router.put('/api/shops/{id}', 'admin', ctx => {
    const current = toShop(find(ctx.params.id));
    const s = parseShop(ctx.body, current);
    db.prepare('UPDATE shops SET nom = ?, description = ?, categorie = ?, image = ?, ville = ?, actif = ? WHERE id = ?')
      .run(s.nom, s.description, s.categorie, s.image, s.ville, s.actif ? 1 : 0, current.id);
    return ok(toShop(find(current.id)));
  });

  router.delete('/api/shops/{id}', 'admin', ctx => {
    const shop = find(ctx.params.id);
    const { n } = db.prepare('SELECT COUNT(*) AS n FROM products WHERE shop_id = ?').get(shop.id);
    if (n > 0) throw new HttpError(409, `Cette boutique contient ${n} produit(s) : supprimez-les ou désactivez la boutique.`);
    db.prepare('DELETE FROM shops WHERE id = ?').run(shop.id);
    return noContent();
  });
}
