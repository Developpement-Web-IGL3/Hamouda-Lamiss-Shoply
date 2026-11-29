import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { OrderService, QTE_MAX } from './order.service';
import { ProductService } from './product.service';
import { PRODUCTS, flushCatalog } from './testing/fixtures';

describe('OrderService (panier)', () => {
  let cart: OrderService;
  let products: ProductService;
  let http: HttpTestingController;

  const setup = () => {
    TestBed.configureTestingModule({ imports: [HttpClientTestingModule] });
    products = TestBed.inject(ProductService);
    cart = TestBed.inject(OrderService);
    http = TestBed.inject(HttpTestingController);
    flushCatalog(http);
  };

  beforeEach(() => localStorage.clear());

  it('merges identical product/size lines and computes totals', () => {
    setup();
    const p = products.getById(1)!;
    cart.ajouter(p, 'M', 2);
    cart.ajouter(p, 'M', 1);
    cart.ajouter(p, 'L', 1);
    expect(cart.panier().length).toBe(2);
    expect(cart.nombreArticles()).toBe(4);
    expect(cart.total()).toBe(p.price * 4);
  });

  it('caps the quantity', () => {
    setup();
    const p = products.getById(1)!;
    cart.ajouter(p, 'M', 1);
    cart.changerQuantite(p.id, 'M', 999);
    expect(cart.panier()[0].qte).toBe(QTE_MAX);
    cart.changerQuantite(p.id, 'M', 0);
    expect(cart.panier()[0].qte).toBe(1);
  });

  it('follows catalog changes: new price, and removal when the product is deleted', () => {
    setup();
    const p = products.getById(1)!;
    cart.ajouter(p, 'M', 1);
    products.update({ ...p, price: 500 }).subscribe();
    http.expectOne('/api/products/1').flush({ ...p, price: 500 });
    expect(cart.total()).toBe(500);
    products.delete(p.id).subscribe();
    http.expectOne('/api/products/1').flush(null, { status: 204, statusText: 'No Content' });
    expect(cart.panier().length).toBe(0);
    expect(cart.total()).toBe(0);
  });

  it('reads the legacy storage format (full product copy)', () => {
    localStorage.setItem('shoply-panier', JSON.stringify([{ product: { id: PRODUCTS[1].id }, taille: '40', qte: 3 }]));
    setup();
    expect(cart.nombreArticles()).toBe(3);
  });
});
