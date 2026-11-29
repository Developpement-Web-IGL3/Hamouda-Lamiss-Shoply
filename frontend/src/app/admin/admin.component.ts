import { Component, computed, signal } from '@angular/core';
import { ProductService } from '../product.service';
import { ShopService } from '../shop.service';
import { OrdersHistoryService, ORDER_STATUSES } from '../orders-history.service';
import { ToastService } from '../toast.service';
import { Iproduct } from '../product.model';
import { Shop } from '../shop.model';
import { ProductPayload } from '../product-editor/product-editor.component';
import { apiMessage } from '../api/api-error';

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
    private toast: ToastService
  ) {
    this.history.load();
  }

  private firstShopId(): number { return this.shops?.all()[0]?.id ?? 1; }
  shopName(id?: number): string { return (id != null ? this.shops.getById(id)?.nom : undefined) ?? '—'; }
  productCount(shopId: number): number { return this.products.all().filter(p => p.shopId === shopId).length; }

  // ----- Produits -----
  saveProduct(data: ProductPayload): void {
    const editing = this.editingProduct;
    const request = editing ? this.products.update({ ...editing, ...data }) : this.products.add(data);
    request.subscribe({
      next: () => { this.toast.show(editing ? 'Produit modifié' : 'Produit ajouté'); this.resetProduct(); },
      error: e => this.toast.show(apiMessage(e, 'Enregistrement du produit impossible.'), 'error')
    });
  }

  editProduct(p: Iproduct): void {
    this.editingProduct = p;
    this.productForm = { ...p };
    this.sizesText = p.sizes.join(', ');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  deleteProduct(p: Iproduct): void {
    if (!confirm(`Supprimer « ${p.name} » ? Il sera aussi retiré des paniers et des favoris.`)) return;
    this.products.delete(p.id).subscribe({
      next: () => {
        if (this.editingProduct?.id === p.id) this.resetProduct();
        this.toast.show('Produit supprimé', 'info');
      },
      error: e => this.toast.show(apiMessage(e, 'Suppression impossible.'), 'error')
    });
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
    const editing = this.editingShop;
    const request = editing
      ? this.shops.update({ ...editing, ...f } as Shop)
      : this.shops.add({ ...emptyShop(), ...f } as Omit<Shop, 'id'>);
    request.subscribe({
      next: () => { this.toast.show(editing ? 'Boutique modifiée' : 'Boutique ajoutée'); this.resetShop(); },
      error: e => this.toast.show(apiMessage(e, 'Enregistrement de la boutique impossible.'), 'error')
    });
  }

  editShop(s: Shop): void {
    this.editingShop = s;
    this.shopForm = { ...s };
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  toggleShop(s: Shop): void {
    this.shops.setActive(s.id, !s.actif).subscribe({
      next: saved => this.toast.show(saved.actif ? `${saved.nom} réactivée` : `${saved.nom} désactivée : ses produits sont masqués`, 'info'),
      error: e => this.toast.show(apiMessage(e), 'error')
    });
  }

  deleteShop(s: Shop): void {
    const count = this.productCount(s.id);
    if (count > 0) {
      this.toast.show(`« ${s.nom} » contient ${count} produit(s). Supprimez-les ou désactivez la boutique.`, 'error', 5000);
      return;
    }
    if (!confirm(`Supprimer la boutique « ${s.nom} » ?`)) return;
    this.shops.delete(s.id).subscribe({
      next: () => {
        if (this.editingShop?.id === s.id) this.resetShop();
        this.toast.show('Boutique supprimée', 'info');
      },
      error: e => this.toast.show(apiMessage(e, 'Suppression impossible.'), 'error')
    });
  }

  resetShop(): void { this.editingShop = null; this.shopForm = emptyShop(); }

  // ----- Commandes -----
  setStatus(id: string, statut: string): void {
    this.history.updateStatus(id, statut).subscribe({
      next: () => this.toast.show(`Commande ${id} : ${statut}`, 'info'),
      error: e => { this.toast.show(apiMessage(e, 'Changement de statut impossible.'), 'error'); this.history.load(); }
    });
  }
}
