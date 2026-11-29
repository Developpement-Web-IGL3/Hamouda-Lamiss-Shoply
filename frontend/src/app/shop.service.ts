import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { Shop } from './shop.model';
import { ShopApiService } from './api/shop-api.service';

/**
 * État des boutiques : un Signal alimenté par l'API REST.
 * Les lectures (all, active, getById) sont synchrones ; les écritures renvoient un Observable
 * et ne modifient le Signal qu'une fois le serveur d'accord.
 */
@Injectable({ providedIn: 'root' })
export class ShopService {
  private readonly api = inject(ShopApiService);
  private readonly store = signal<Shop[]>([]);
  private readonly _loaded = signal(false);

  /** Toutes les boutiques, y compris désactivées (administration). */
  readonly all = this.store.asReadonly();
  /** Boutiques visibles par les clients. */
  readonly active = computed(() => this.store().filter(s => s.actif));
  /** Vrai une fois la première réponse de l'API reçue (succès ou échec). */
  readonly loaded = this._loaded.asReadonly();

  constructor() { this.refresh(); }

  refresh(): void {
    this.api.getAll().subscribe({
      next: list => { this.store.set(list); this._loaded.set(true); },
      error: () => this._loaded.set(true)
    });
  }

  getAll(): Shop[] { return this.active(); }
  getById(id: number): Shop | undefined { return this.store().find(s => s.id === id); }

  add(shop: Omit<Shop, 'id'>): Observable<Shop> {
    return this.api.create(shop).pipe(tap(created => this.store.update(list => [...list, created])));
  }

  update(shop: Shop): Observable<Shop> {
    return this.api.update(shop.id, shop).pipe(tap(saved => this.store.update(list => list.map(s => s.id === saved.id ? saved : s))));
  }

  setActive(id: number, actif: boolean): Observable<Shop> {
    return this.api.update(id, { actif }).pipe(tap(saved => this.store.update(list => list.map(s => s.id === saved.id ? saved : s))));
  }

  delete(id: number): Observable<void> {
    return this.api.delete(id).pipe(tap(() => this.store.update(list => list.filter(s => s.id !== id))));
  }
}
