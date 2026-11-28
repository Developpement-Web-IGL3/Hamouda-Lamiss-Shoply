import { Injectable, computed, inject } from '@angular/core';
import { Iproduct } from './product.model';
import { ProductService } from './product.service';
import { ToastService } from './toast.service';
import { persisted } from './storage.util';

@Injectable({ providedIn: 'root' })
export class FavoriteService {
  private readonly productService = inject(ProductService);
  private readonly toast = inject(ToastService);
  private readonly store = persisted<number[]>('shoply_favorites', [], raw => Array.isArray(raw) ? raw.map(Number) : []);

  readonly favorites = this.store.value;

  /** Produits favoris encore disponibles (les produits supprimés ou masqués disparaissent automatiquement). */
  readonly products = computed<Iproduct[]>(() => {
    const catalog = this.productService.catalog();
    return this.store.value()
      .map(id => catalog.find(p => p.id === id))
      .filter((p): p is Iproduct => !!p);
  });

  readonly count = computed(() => this.products().length);

  isFavorite(id: number): boolean { return this.store.value().includes(id); }

  toggle(id: number): void {
    const adding = !this.isFavorite(id);
    this.store.update(current => adding ? [...current, id] : current.filter(x => x !== id));
    const name = this.productService.getById(id)?.name ?? 'Produit';
    this.toast.show(adding ? `${name} ajouté aux favoris` : `${name} retiré des favoris`, 'info');
  }

  remove(id: number): void {
    this.store.update(current => current.filter(x => x !== id));
  }

  clear(): void { this.store.set([]); }
}
