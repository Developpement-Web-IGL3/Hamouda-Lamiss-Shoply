import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { Iproduct } from './product.model';
import { ShopService } from './shop.service';
import { ProductApiService } from './api/product-api.service';

/**
 * État du catalogue : un Signal alimenté par l'API REST.
 * `catalog` (produits des boutiques actives) et `categories` en sont dérivés avec `computed`,
 * donc le panier, les favoris et les écrans se mettent à jour automatiquement.
 */
@Injectable({ providedIn: 'root' })
export class ProductService {
  private readonly shops = inject(ShopService);
  private readonly api = inject(ProductApiService);
  private readonly store = signal<Iproduct[]>([]);
  private readonly _loaded = signal(false);

  /** Tous les produits (administration). */
  readonly all = this.store.asReadonly();
  readonly loaded = this._loaded.asReadonly();

  /** Produits visibles par les clients : on masque ceux des boutiques désactivées. */
  readonly catalog = computed(() => this.store().filter(p => this.shops.getById(p.shopId ?? -1)?.actif !== false));

  readonly categories = computed(() => [...new Set(this.catalog().map(p => p.category))].sort((a, b) => a.localeCompare(b, 'fr')));

  constructor() { this.refresh(); }

  refresh(): void {
    this.api.getAll().subscribe({
      next: list => { this.store.set(list); this._loaded.set(true); },
      error: () => this._loaded.set(true)
    });
  }

  getAll(): Iproduct[] { return this.catalog(); }
  getById(id: number): Iproduct | undefined { return this.catalog().find(p => p.id === id); }
  getByShop(shopId: number): Iproduct[] { return this.catalog().filter(p => p.shopId === shopId); }
  getFeatured(): Iproduct[] { return this.catalog().slice(0, 4); }

  getRelated(product: Iproduct, limit = 4): Iproduct[] {
    const others = this.catalog().filter(p => p.id !== product.id);
    const score = (p: Iproduct) => (p.category === product.category ? 2 : 0) + (p.shopId === product.shopId ? 1 : 0);
    return others.sort((a, b) => score(b) - score(a)).slice(0, limit);
  }

  add(product: Omit<Iproduct, 'id'>): Observable<Iproduct> {
    return this.api.create(product).pipe(tap(created => this.store.update(list => [...list, created])));
  }

  update(product: Iproduct): Observable<Iproduct> {
    return this.api.update(product.id, product).pipe(tap(saved => this.store.update(list => list.map(p => p.id === saved.id ? saved : p))));
  }

  delete(id: number): Observable<void> {
    return this.api.delete(id).pipe(tap(() => this.store.update(list => list.filter(p => p.id !== id))));
  }
}
