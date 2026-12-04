import { Component, computed, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Iproduct } from '../product.model';
import { ProductService } from '../product.service';
import { ShopService } from '../shop.service';

type SortKey = 'default' | 'price-asc' | 'price-desc' | 'name';

@Component({
  selector: 'app-catalog',
  templateUrl: './catalog.component.html',
  styleUrls: ['./catalog.component.css']
})
export class CatalogComponent {
  // 1) ÉTAT : ce que l'utilisateur choisit (signals modifiables)
  readonly query = signal('');                    // texte recherché
  readonly category = signal('');                 // catégorie ('' = toutes)
  readonly shopId = signal<number | null>(null);  // boutique (null = toutes)
  readonly sort = signal<SortKey>('default');     // ordre de tri

  // 2) DONNÉES : lues depuis les services (eux aussi des signals)
  readonly shops = this.shopService.active;

  // Catégories avec leur nombre de produits, pour les boutons de filtre
  readonly categories = computed(() =>
    this.productService.categories().map(name => ({
      name,
      count: this.productService.catalog().filter(p => p.category === name).length
    }))
  );

  // 3) RÉSULTAT : se recalcule tout seul dès qu'un signal ci-dessus change
  readonly filtered = computed<Iproduct[]>(() => {
    const texte = this.query().trim().toLowerCase();

    // a) filtrer
    const produits = this.productService.catalog().filter(p => {
      const bonneCategorie = !this.category() || p.category === this.category();
      const bonneBoutique = this.shopId() === null || p.shopId === this.shopId();
      const bonTexte = !texte || `${p.name} ${p.description}`.toLowerCase().includes(texte);
      return bonneCategorie && bonneBoutique && bonTexte;
    });

    // b) trier (sur une copie, pour ne pas toucher au catalogue)
    const copie = [...produits];
    if (this.sort() === 'price-asc') copie.sort((a, b) => a.price - b.price);
    if (this.sort() === 'price-desc') copie.sort((a, b) => b.price - a.price);
    if (this.sort() === 'name') copie.sort((a, b) => a.name.localeCompare(b.name, 'fr'));
    return copie;
  });

  // Vrai si au moins un filtre est actif (affiche le bouton « Réinitialiser »)
  readonly hasFilters = computed(() => !!(this.query() || this.category() || this.shopId() !== null));

  constructor(private productService: ProductService, private shopService: ShopService, route: ActivatedRoute) {
    // Un lien comme /catalog?category=Chaussures&shop=2 ouvre le catalogue déjà filtré
    route.queryParamMap.pipe(takeUntilDestroyed()).subscribe(params => {
      this.category.set(params.get('category') ?? '');
      this.query.set(params.get('q') ?? '');
      const shop = Number(params.get('shop'));
      this.shopId.set(shop > 0 ? shop : null);
    });
  }

  // Optimisation de *ngFor : ne redessine que les cartes modifiées
  trackById(_: number, p: Iproduct): number { return p.id; }

  onShop(value: string): void { this.shopId.set(value === '' ? null : Number(value)); }

  reset(): void {
    this.query.set('');
    this.category.set('');
    this.shopId.set(null);
    this.sort.set('default');
  }
}
