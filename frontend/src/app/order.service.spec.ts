import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { OrderService, QTE_MAX } from './order.service';
import { ProductService } from './product.service';
import { flushCatalog } from './testing/fixtures';

/** Tests du panier (OrderService) : ajout, total, limite de quantité, suppression. */
describe('OrderService (panier)', () => {
  let panier: OrderService;
  let produits: ProductService;

  beforeEach(() => {
    localStorage.clear();   // panier vide au départ
    TestBed.configureTestingModule({ imports: [HttpClientTestingModule] });
    produits = TestBed.inject(ProductService);
    panier = TestBed.inject(OrderService);
    flushCatalog(TestBed.inject(HttpTestingController));   // le catalogue est chargé (3 produits)
  });

  it('commence vide', () => {
    expect(panier.nombreArticles()).toBe(0);
    expect(panier.total()).toBe(0);
  });

  it('calcule le nombre d\'articles et le total', () => {
    const tshirt = produits.getById(1)!;   // 35 DT
    const baskets = produits.getById(2)!;  // 120 DT

    panier.ajouter(tshirt, 'M', 2);        // 2 x 35 = 70
    panier.ajouter(baskets, '40', 1);      // 1 x 120 = 120

    expect(panier.nombreArticles()).toBe(3);
    expect(panier.total()).toBe(190);
  });

  it('fusionne le même produit dans la même taille', () => {
    const tshirt = produits.getById(1)!;

    panier.ajouter(tshirt, 'M', 1);
    panier.ajouter(tshirt, 'M', 1);

    expect(panier.panier().length).toBe(1);        // une seule ligne
    expect(panier.panier()[0].qte).toBe(2);        // de quantité 2
  });

  it('limite la quantité au maximum autorisé', () => {
    const tshirt = produits.getById(1)!;
    panier.ajouter(tshirt, 'M', 1);

    panier.changerQuantite(tshirt.id, 'M', 999);

    expect(panier.panier()[0].qte).toBe(QTE_MAX);
  });

  it('supprime une ligne puis vide le panier', () => {
    const tshirt = produits.getById(1)!;
    panier.ajouter(tshirt, 'M', 1);

    panier.supprimer(tshirt.id, 'M');
    expect(panier.nombreArticles()).toBe(0);

    panier.ajouter(tshirt, 'L', 1);
    panier.vider();
    expect(panier.panier().length).toBe(0);
  });
});
