import { Injectable, computed, inject } from '@angular/core';
import { Iproduct } from './product.model';
import { ProductService } from './product.service';
import { ToastService } from './toast.service';
import { persisted } from './storage.util';

/** Ligne de panier « résolue » : le produit est toujours la version à jour du catalogue. */
export interface ArticlePanier {
  product: Iproduct;
  taille: string;
  qte: number;
}

interface LignePersistee { productId: number; taille: string; qte: number; }

export const QTE_MAX = 10;

/** Accepte l'ancien format (produit complet copié dans le panier) et le nouveau (id seulement). */
function migrate(raw: unknown): LignePersistee[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((l: any) => ({ productId: Number(l?.productId ?? l?.product?.id), taille: String(l?.taille ?? ''), qte: Number(l?.qte) || 1 }))
    .filter(l => Number.isFinite(l.productId) && l.taille);
}

@Injectable({ providedIn: 'root' })
export class OrderService {
  private readonly productService = inject(ProductService);
  private readonly toast = inject(ToastService);
  private readonly store = persisted<LignePersistee[]>('shoply-panier', [], migrate);

  readonly panier = computed<ArticlePanier[]>(() => {
    const catalog = this.productService.catalog();
    const lignes: ArticlePanier[] = [];
    for (const l of this.store.value()) {
      const product = catalog.find(p => p.id === l.productId);
      if (product) lignes.push({ product, taille: l.taille, qte: l.qte });
    }
    return lignes;
  });

  readonly nombreArticles = computed(() => this.panier().reduce((s, l) => s + l.qte, 0));
  readonly total = computed(() => this.panier().reduce((s, l) => s + l.product.price * l.qte, 0));

  ajouter(product: Iproduct, taille: string, qte = 1): void {
    const existe = this.store.value().some(l => l.productId === product.id && l.taille === taille);
    this.store.update(lignes => existe
      ? lignes.map(l => l.productId === product.id && l.taille === taille ? { ...l, qte: Math.min(QTE_MAX, l.qte + qte) } : l)
      : [...lignes, { productId: product.id, taille, qte: Math.min(QTE_MAX, qte) }]);
    this.toast.show(`${product.name} (${taille}) ajouté au panier`);
  }

  changerQuantite(productId: number, taille: string, qte: number): void {
    const valeur = Math.min(QTE_MAX, Math.max(1, Math.floor(qte)));
    this.store.update(lignes => lignes.map(l => l.productId === productId && l.taille === taille ? { ...l, qte: valeur } : l));
  }

  supprimer(productId: number, taille: string): void {
    this.store.update(lignes => lignes.filter(l => !(l.productId === productId && l.taille === taille)));
  }

  vider(): void { this.store.set([]); }
}
