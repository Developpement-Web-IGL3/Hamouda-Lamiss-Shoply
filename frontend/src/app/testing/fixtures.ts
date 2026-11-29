import { HttpTestingController } from '@angular/common/http/testing';
import { Iproduct } from '../product.model';
import { Shop } from '../shop.model';

export const SHOPS: Shop[] = [
  { id: 1, nom: 'Chic Avenue', description: '', categorie: 'Mode', image: 'https://x.tn/1.jpg', ville: 'Tunis', actif: true },
  { id: 2, nom: 'Urban Style', description: '', categorie: 'Streetwear', image: 'https://x.tn/2.jpg', ville: 'Tunis', actif: true }
];

export const PRODUCTS: Iproduct[] = [
  { id: 1, name: 'T-shirt blanc', description: '', category: 'Vêtements', price: 35, image: 'x', sizes: ['S', 'M', 'L'], shopId: 1 },
  { id: 2, name: 'Baskets', description: '', category: 'Chaussures', price: 120, image: 'x', sizes: ['40', '41'], shopId: 2 },
  { id: 3, name: 'Sac à main', description: '', category: 'Accessoires', price: 85, image: 'x', sizes: ['Unique'], shopId: 1 }
];

export const CLIENT = { id: 2, nom: 'Ben', prenom: 'Sami', email: 'sami@test.tn', role: 'client' as const };
export const ADMIN = { id: 1, nom: 'Admin', prenom: 'Shoply', email: 'admin@shoply.com', role: 'admin' as const };

/** Répond aux deux requêtes de chargement émises dès qu'un ProductService est créé. */
export function flushCatalog(http: HttpTestingController, products = PRODUCTS, shops = SHOPS): void {
  http.expectOne('/api/shops').flush(shops);
  http.expectOne('/api/products').flush(products);
}

/** Simule une session ouverte (à appeler avant la première injection d'AuthService). */
export function loginAs(user: typeof CLIENT | typeof ADMIN = CLIENT, token = 'jeton-test'): void {
  localStorage.setItem('shoply_session', JSON.stringify({ token, user }));
}
