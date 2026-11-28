import { Injectable, computed, inject } from '@angular/core';
import { Iproduct } from './product.model';
import { ShopService } from './shop.service';
import { persisted } from './storage.util';

const IMG = 'https://images.unsplash.com/';

const DEFAULT_PRODUCTS: Iproduct[] = [
  { id: 1, name: 'T-shirt blanc', description: 'T-shirt en coton confortable', category: 'Vêtements', price: 35, image: IMG + 'photo-1521572163474-6864f9cf17ab?w=500', sizes: ['S', 'M', 'L', 'XL', 'XXL'], shopId: 1 },
  { id: 2, name: 'Jean bleu', description: 'Jean classique pour tous les jours', category: 'Vêtements', price: 70, image: IMG + 'photo-1542272604-787c3835535d?w=500', sizes: ['36', '38', '40', '42', '44'], shopId: 2 },
  { id: 3, name: 'Robe noire', description: 'Robe élégante pour les sorties', category: 'Vêtements', price: 95, image: 'assets/robe-noire.webp', sizes: ['S', 'M', 'L', 'XL'], shopId: 1 },
  { id: 4, name: 'Veste en jean', description: 'Veste moderne et décontractée', category: 'Vêtements', price: 110, image: IMG + 'photo-1543076447-215ad9ba6923?w=500', sizes: ['S', 'M', 'L', 'XL'], shopId: 2 },
  { id: 5, name: 'Baskets blanches', description: 'Baskets confortables et tendance', category: 'Chaussures', price: 120, image: IMG + 'photo-1542291026-7eec264c27ff?w=500', sizes: ['38', '39', '40', '41', '42', '43'], shopId: 4 },
  { id: 6, name: 'Bottes en cuir', description: 'Bottes élégantes pour l’hiver', category: 'Chaussures', price: 180, image: IMG + 'photo-1608256246200-53e635b5b65f?w=500', sizes: ['36', '37', '38', '39', '40', '41'], shopId: 3 },
  { id: 7, name: 'Sandales', description: 'Sandales légères pour l’été', category: 'Chaussures', price: 55, image: IMG + 'photo-1562273138-f46be4ebdf33?w=500', sizes: ['36', '37', '38', '39', '40', '41'], shopId: 3 },
  { id: 8, name: 'Sac à main', description: 'Sac élégant pour femme', category: 'Accessoires', price: 85, image: IMG + 'photo-1584917865442-de89df76afd3?w=500', sizes: ['Unique'], shopId: 1 },
  { id: 9, name: 'Sac à dos', description: 'Sac pratique pour les cours', category: 'Accessoires', price: 65, image: IMG + 'photo-1553062407-98eeb64c6a62?w=500', sizes: ['Unique'], shopId: 5 },
  { id: 10, name: 'Casquette noire', description: 'Casquette réglable et moderne', category: 'Accessoires', price: 25, image: IMG + 'photo-1588850561407-ed78c282e89b?w=500', sizes: ['Unique'], shopId: 5 },
  { id: 11, name: 'Montre classique', description: 'Montre avec bracelet élégant', category: 'Accessoires', price: 150, image: IMG + 'photo-1523275335684-37898b6baf30?w=500', sizes: ['Unique'], shopId: 5 },
  { id: 12, name: 'Lunettes de soleil', description: 'Lunettes avec monture moderne', category: 'Accessoires', price: 45, image: IMG + 'photo-1511499767150-a48a237f0083?w=500', sizes: ['Unique'], shopId: 5 },
  { id: 13, name: 'Sweat-shirt', description: 'Sweat-shirt doux et confortable', category: 'Vêtements', price: 80, image: IMG + 'photo-1556821840-3a63f95609a7?w=500', sizes: ['S', 'M', 'L', 'XL', 'XXL'], shopId: 2 },
  { id: 14, name: 'Portefeuille', description: 'Portefeuille compact et pratique', category: 'Accessoires', price: 40, image: IMG + 'photo-1627123424574-724758594e93?w=500', sizes: ['Unique'], shopId: 5 },
  { id: 15, name: 'Chaussures de sport', description: 'Chaussures adaptées au sport', category: 'Chaussures', price: 140, image: IMG + 'photo-1552346154-21d32810aba3?w=500', sizes: ['38', '39', '40', '41', '42', '43', '44'], shopId: 4 }
];

/** Remet d'aplomb un produit lu depuis une ancienne sauvegarde. */
function normalize(p: Iproduct): Iproduct {
  return {
    ...p,
    price: Number(p.price) || 0,
    image: p.image === 'assets/robe noire.webp' ? 'assets/robe-noire.webp' : p.image,
    sizes: Array.isArray(p.sizes) && p.sizes.length ? p.sizes : ['Unique'],
    shopId: p.shopId ?? DEFAULT_PRODUCTS.find(d => d.id === p.id)?.shopId ?? 1
  };
}

@Injectable({ providedIn: 'root' })
export class ProductService {
  private readonly shops = inject(ShopService);

  private readonly store = persisted<Iproduct[]>('shoply_products', DEFAULT_PRODUCTS,
    raw => Array.isArray(raw) ? (raw as Iproduct[]).map(normalize) : DEFAULT_PRODUCTS);

  /** Compteur d'identifiants : un id supprimé n'est jamais réattribué (favoris et paniers restent cohérents). */
  private readonly seq = persisted<number>('shoply_product_seq', 0, raw => Number(raw) || 0);

  /** Tous les produits (administration). */
  readonly all = this.store.value;

  /** Produits visibles par les clients : on masque ceux des boutiques désactivées. */
  readonly catalog = computed(() => this.store.value().filter(p => this.shops.getById(p.shopId ?? -1)?.actif !== false));

  readonly categories = computed(() => [...new Set(this.catalog().map(p => p.category))].sort((a, b) => a.localeCompare(b, 'fr')));

  getAll(): Iproduct[] { return this.catalog(); }
  getById(id: number): Iproduct | undefined { return this.catalog().find(p => p.id === id); }
  getByShop(shopId: number): Iproduct[] { return this.catalog().filter(p => p.shopId === shopId); }
  getFeatured(): Iproduct[] { return this.catalog().slice(0, 4); }

  getRelated(product: Iproduct, limit = 4): Iproduct[] {
    const others = this.catalog().filter(p => p.id !== product.id);
    const score = (p: Iproduct) => (p.category === product.category ? 2 : 0) + (p.shopId === product.shopId ? 1 : 0);
    return others.sort((a, b) => score(b) - score(a)).slice(0, limit);
  }

  add(product: Omit<Iproduct, 'id'>): Iproduct {
    const id = Math.max(this.seq.value(), ...this.store.value().map(p => p.id)) + 1;
    const created = normalize({ ...product, id });
    this.seq.set(id);
    this.store.update(list => [...list, created]);
    return created;
  }

  update(product: Iproduct): void {
    this.store.update(list => list.map(p => p.id === product.id ? normalize(product) : p));
  }

  delete(id: number): void {
    this.store.update(list => list.filter(p => p.id !== id));
  }
}
