import { Injectable, computed } from '@angular/core';
import { Shop } from './shop.model';
import { persisted } from './storage.util';

const DEFAULT_SHOPS: Shop[] = [
  { id: 1, nom: 'Chic Avenue', description: 'Des pièces élégantes pour tous les jours : robes, sacs et essentiels.', categorie: 'Mode féminine', image: 'https://images.unsplash.com/photo-1483985988355-763728e1935b?w=900', ville: 'Tunis', actif: true },
  { id: 2, nom: 'Urban Style', description: 'Une sélection streetwear, denim et looks urbains.', categorie: 'Streetwear', image: 'https://images.unsplash.com/photo-1529139574466-a303027c1d8b?w=900', ville: 'Tunis', actif: true },
  { id: 3, nom: 'Elegance', description: 'Des tenues raffinées et des chaussures pour vos occasions.', categorie: 'Mode élégante', image: 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=900', ville: 'Sousse', actif: true },
  { id: 4, nom: 'Sportify', description: 'Des vêtements et chaussures pour bouger avec confort.', categorie: 'Sport', image: 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=900', ville: 'Tunis', actif: true },
  { id: 5, nom: 'Accessory World', description: 'Sacs, montres, lunettes et accessoires pour compléter votre style.', categorie: 'Accessoires', image: 'https://images.unsplash.com/photo-1491637639811-60e2756cc1c7?w=900', ville: 'Monastir', actif: true }
];

@Injectable({ providedIn: 'root' })
export class ShopService {
  private readonly store = persisted<Shop[]>('shoply_shops', DEFAULT_SHOPS,
    raw => Array.isArray(raw) ? (raw as Shop[]).map(s => ({ ...s, actif: s.actif !== false })) : DEFAULT_SHOPS);

  /** Toutes les boutiques, y compris désactivées (administration). */
  readonly all = this.store.value;
  /** Boutiques visibles par les clients. */
  readonly active = computed(() => this.store.value().filter(s => s.actif));

  getAll(): Shop[] { return this.active(); }
  getById(id: number): Shop | undefined { return this.store.value().find(s => s.id === id); }

  add(shop: Omit<Shop, 'id'>): Shop {
    const created: Shop = { ...shop, actif: shop.actif ?? true, id: Math.max(0, ...this.store.value().map(s => s.id)) + 1 };
    this.store.update(list => [...list, created]);
    return created;
  }

  update(shop: Shop): void { this.store.update(list => list.map(s => s.id === shop.id ? shop : s)); }
  setActive(id: number, actif: boolean): void { this.store.update(list => list.map(s => s.id === id ? { ...s, actif } : s)); }
  delete(id: number): void { this.store.update(list => list.filter(s => s.id !== id)); }
}
