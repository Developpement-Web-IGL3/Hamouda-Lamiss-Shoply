import { Component, computed, signal } from '@angular/core';
import { ProductService } from '../product.service';
import { ShopService } from '../shop.service';
import { OrdersHistoryService, ORDER_STATUSES } from '../orders-history.service';
import { ToastService } from '../toast.service';
import { Iproduct } from '../product.model';
import { Shop } from '../shop.model';
import { ProductPayload } from '../product-editor/product-editor.component';
import { ProductApiService } from '../api/product-api.service';
import { ShopApiService } from '../api/shop-api.service';

type Tab = 'dashboard' | 'orders' | 'products' | 'shops';

const emptyProduct = (shopId: number): Partial<Iproduct> => ({ name: '', description: '', category: 'Vêtements', price: 0, image: '', shopId });
const emptyShop = (): Partial<Shop> => ({ nom: '', description: '', categorie: 'Mode', image: '', ville: 'Tunis', actif: true });

@Component({ selector: 'app-admin', templateUrl: './admin.component.html', styleUrls: ['./admin.component.css'] })
export class AdminComponent {
  readonly statuses = ORDER_STATUSES;
  readonly tab = signal<Tab>('dashboard');
  readonly tabs: { id: Tab; label: string }[] = [
    { id: 'dashboard', label: 'Tableau de bord' }, { id: 'orders', label: 'Commandes' },
    { id: 'products', label: 'Produits' }, { id: 'shops', label: 'Boutiques' }
  ];

  readonly productQuery = signal('');
  readonly visibleProducts = computed(() => {
    const q = this.productQuery().trim().toLowerCase();
    return this.products.all().filter(p => !q || `${p.name} ${p.category}`.toLowerCase().includes(q));
  });
  readonly categories = computed(() => [...new Set([...this.products.all().map(p => p.category), 'Vêtements', 'Chaussures', 'Accessoires'])]);
  readonly recentOrders = computed(() => this.history.orders().slice(0, 5));

  editingProduct: Iproduct | null = null;
  productForm: Partial<Iproduct> = emptyProduct(this.firstShopId());
  sizesText = 'S, M, L';

  editingShop: Shop | null = null;
  shopForm: Partial<Shop> = emptyShop();

  constructor(
    public products: ProductService, public shops: ShopService, public history: OrdersHistoryService,
    private toast: ToastService, private productApi: ProductApiService, private shopApi: ShopApiService
  ) {}

  private firstShopId(): number { return this.shops?.all()[0]?.id ?? 1; }
  shopName(id?: number): string { return (id != null ? this.shops.getById(id)?.nom : undefined) ?? '—'; }
  productCount(shopId: number): number { return this.products.all().filter(p => p.shopId === shopId).length; }

  // ----- Produits -----
  saveProduct(data: ProductPayload): void {
    if (this.editingProduct) {
      const updated = { ...this.editingProduct, ...data };
      this.productApi.update(updated.id, updated).subscribe({
        next: () => this.toast.show('Produit modifié sur le serveur'),
        error: () => this.toast.show('API indisponible : modification conservée localement', 'info')
      });
      this.products.update(updated);
    } else {
      this.productApi.create(data).subscribe({
        next: () => this.toast.show('Produit ajouté sur le serveur'),
        error: () => this.toast.show('API indisponible : produit ajouté en mode local', 'info')
      });
      this.products.add(data);
    }
    this.resetProduct();
  }

  editProduct(p: Iproduct): void {
    this.editingProduct = p;
    this.productForm = { ...p };
    this.sizesText = p.sizes.join(', ');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  deleteProduct(p: Iproduct): void {
    if (!confirm(`Supprimer « ${p.name} » ? Il sera aussi retiré des paniers et des favoris.`)) return;
    this.productApi.delete(p.id).subscribe({ error: () => this.toast.show('API indisponible : suppression locale uniquement', 'info') });
    this.products.delete(p.id);
    if (this.editingProduct?.id === p.id) this.resetProduct();
    this.toast.show('Produit supprimé', 'info');
  }

  resetProduct(): void {
    this.editingProduct = null;
    this.productForm = emptyProduct(this.firstShopId());
    this.sizesText = 'S, M, L';
  }

  // ----- Boutiques -----
  saveShop(): void {
    const f = this.shopForm;
    if (!f.nom?.trim() || !f.image?.trim()) { this.toast.show('Le nom et l\'image sont obligatoires.', 'error'); return; }
    if (this.editingShop) {
      this.shops.update({ ...this.editingShop, ...f } as Shop);
      this.shopApi.update(this.editingShop.id, { ...this.editingShop, ...f }).subscribe({ error: () => this.toast.show('API boutiques indisponible : modification locale', 'info') });
      this.toast.show('Boutique modifiée');
    } else {
      const data = { ...emptyShop(), ...f } as Omit<Shop, 'id'>;
      this.shops.add(data);
      this.shopApi.create(data).subscribe({ error: () => this.toast.show('API boutiques indisponible : ajout local', 'info') });
      this.toast.show('Boutique ajoutée');
    }
    this.resetShop();
  }

  editShop(s: Shop): void {
    this.editingShop = s;
    this.shopForm = { ...s };
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  toggleShop(s: Shop): void {
    this.shops.setActive(s.id, !s.actif);
    this.toast.show(s.actif ? `${s.nom} désactivée : ses produits sont masqués` : `${s.nom} réactivée`, 'info');
  }

  deleteShop(s: Shop): void {
    const count = this.productCount(s.id);
    if (count > 0) {
      this.toast.show(`« ${s.nom} » contient ${count} produit(s). Supprimez-les ou désactivez la boutique.`, 'error', 5000);
      return;
    }
    if (!confirm(`Supprimer la boutique « ${s.nom} » ?`)) return;
    this.shopApi.delete(s.id).subscribe({ error: () => this.toast.show('API boutiques indisponible : suppression locale', 'info') });
    this.shops.delete(s.id);
    if (this.editingShop?.id === s.id) this.resetShop();
    this.toast.show('Boutique supprimée', 'info');
  }

  resetShop(): void { this.editingShop = null; this.shopForm = emptyShop(); }

  // ----- Commandes -----
  setStatus(id: string, statut: string): void {
    this.history.updateStatus(id, statut);
    this.toast.show(`Commande ${id} : ${statut}`, 'info');
  }
}
