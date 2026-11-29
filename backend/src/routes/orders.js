import { randomBytes } from 'node:crypto';
import { HttpError, created, noContent, ok } from '../http.js';
import { toOrder, toProduct } from '../db.js';
import { parseOrder, parseStatus } from '../validators.js';

const newOrderId = () => 'CMD-' + Date.now().toString(36).toUpperCase() + randomBytes(2).toString('hex').toUpperCase();

export function orderRoutes(router, { db }) {
  /** Retrouve une commande ; un client ne voit que les siennes (404 plutôt que 403 : on ne révèle rien). */
  const findFor = (id, user) => {
    const row = db.prepare('SELECT * FROM orders WHERE id = ?').get(id);
    if (!row || (user.role !== 'admin' && row.user_id !== user.id)) throw new HttpError(404, 'Commande introuvable.');
    return row;
  };

  router.get('/api/orders', 'user', ctx => {
    const rows = ctx.user.role === 'admin'
      ? db.prepare('SELECT * FROM orders ORDER BY date DESC').all()
      : db.prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY date DESC').all(ctx.user.id);
    return ok(rows.map(toOrder));
  });

  router.get('/api/orders/{id}', 'user', ctx => ok(toOrder(findFor(ctx.params.id, ctx.user))));

  router.post('/api/orders', 'user', ctx => {
    const { items, mode, livraison } = parseOrder(ctx.body);
    const errors = [];
    const articles = [];
    let total = 0;
    items.forEach((item, i) => {
      const row = db.prepare(
        'SELECT p.*, s.actif AS shop_actif FROM products p JOIN shops s ON s.id = p.shop_id WHERE p.id = ?'
      ).get(item.productId);
      if (!row || !row.shop_actif) return errors.push({ field: `articles[${i}].productId`, message: 'Produit indisponible.' });
      const product = toProduct(row);
      if (!product.sizes.includes(item.taille)) {
        return errors.push({ field: `articles[${i}].taille`, message: `Taille indisponible (${product.sizes.join(', ')}).` });
      }
      // Le prix vient toujours de la base : jamais du client.
      total += product.price * item.qte;
      articles.push({ product, taille: item.taille, qte: item.qte });
    });
    if (errors.length) throw new HttpError(400, 'Commande invalide.', errors);

    const order = {
      id: newOrderId(), date: new Date().toISOString(), total: Math.round(total * 100) / 100, statut: 'Confirmée',
      client: `${ctx.user.prenom} ${ctx.user.nom}`
    };
    db.prepare('INSERT INTO orders (id, user_id, user_email, client, date, total, statut, mode, livraison, articles) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .run(order.id, ctx.user.id, ctx.user.email, order.client, order.date, order.total, order.statut, mode,
        JSON.stringify(livraison), JSON.stringify(articles));
    return created(toOrder(db.prepare('SELECT * FROM orders WHERE id = ?').get(order.id)));
  });

  router.patch('/api/orders/{id}/status', 'user', ctx => {
    const statut = parseStatus(ctx.body);
    const row = findFor(ctx.params.id, ctx.user);
    if (ctx.user.role !== 'admin') {
      // Un client peut seulement annuler une commande encore « Confirmée ».
      if (statut !== 'Annulée') throw new HttpError(403, 'Vous pouvez uniquement annuler votre commande.');
      if (row.statut !== 'Confirmée') throw new HttpError(409, 'Cette commande ne peut plus être annulée.');
    }
    db.prepare('UPDATE orders SET statut = ? WHERE id = ?').run(statut, row.id);
    return ok(toOrder(db.prepare('SELECT * FROM orders WHERE id = ?').get(row.id)));
  });

  router.delete('/api/orders/{id}', 'admin', ctx => {
    const row = findFor(ctx.params.id, ctx.user);
    db.prepare('DELETE FROM orders WHERE id = ?').run(row.id);
    return noContent();
  });
}
