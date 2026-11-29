import { HttpError, created, intParam, noContent, ok } from '../http.js';
import { toProduct } from '../db.js';
import { parseProduct } from '../validators.js';

export function productRoutes(router, { db }) {
  const find = id => {
    const row = db.prepare('SELECT * FROM products WHERE id = ?').get(intParam(id));
    if (!row) throw new HttpError(404, 'Produit introuvable.');
    return row;
  };
  const assertShop = shopId => {
    if (!db.prepare('SELECT 1 FROM shops WHERE id = ?').get(shopId)) {
      throw new HttpError(400, 'Données invalides.', [{ field: 'shopId', message: 'Cette boutique n\'existe pas.' }]);
    }
  };

  router.get('/api/products', false, ctx => {
    const where = [];
    const args = [];
    const { shopId, category, q } = ctx.query;
    if (shopId) { where.push('shop_id = ?'); args.push(intParam(shopId, 'shopId')); }
    if (category) { where.push('category = ?'); args.push(category); }
    if (q) { where.push('(name LIKE ? OR description LIKE ?)'); args.push(`%${q}%`, `%${q}%`); }
    const sql = `SELECT * FROM products ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY id`;
    return ok(db.prepare(sql).all(...args).map(toProduct));
  });

  router.get('/api/products/{id}', false, ctx => ok(toProduct(find(ctx.params.id))));

  router.post('/api/products', 'admin', ctx => {
    const p = parseProduct(ctx.body);
    assertShop(p.shopId);
    const info = db.prepare('INSERT INTO products (name, description, category, price, image, sizes, shop_id) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .run(p.name, p.description, p.category, p.price, p.image, JSON.stringify(p.sizes), p.shopId);
    return created(toProduct(find(Number(info.lastInsertRowid))));
  });

  router.put('/api/products/{id}', 'admin', ctx => {
    const current = toProduct(find(ctx.params.id));
    const p = parseProduct(ctx.body, current);
    assertShop(p.shopId);
    db.prepare('UPDATE products SET name = ?, description = ?, category = ?, price = ?, image = ?, sizes = ?, shop_id = ? WHERE id = ?')
      .run(p.name, p.description, p.category, p.price, p.image, JSON.stringify(p.sizes), p.shopId, current.id);
    return ok(toProduct(find(current.id)));
  });

  router.delete('/api/products/{id}', 'admin', ctx => {
    const product = find(ctx.params.id);
    // Les commandes passées gardent une copie du produit : on peut supprimer sans casser l'historique.
    db.prepare('DELETE FROM products WHERE id = ?').run(product.id);
    return noContent();
  });
}
