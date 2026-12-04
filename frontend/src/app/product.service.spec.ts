import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { ProductService } from './product.service';
import { PRODUCTS, flushCatalog } from './testing/fixtures';

/**
 * Tests de ProductService.
 * Principe : on ne lance pas le vrai serveur. HttpTestingController joue le rôle d'un FAUX serveur :
 * on regarde la requête envoyée par le service, puis on choisit nous-mêmes la réponse (flush).
 */
describe('ProductService', () => {
  let service: ProductService;
  let http: HttpTestingController;

  // Avant chaque test : on crée un service tout neuf avec le faux serveur.
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ imports: [HttpClientTestingModule] });
    service = TestBed.inject(ProductService);
    http = TestBed.inject(HttpTestingController);
  });

  // Après chaque test : on vérifie qu'aucune requête inattendue n'est restée sans réponse.
  afterEach(() => http.verify());

  it('charge le catalogue depuis l\'API', () => {
    expect(service.getAll().length).toBe(0);   // avant la réponse : vide
    flushCatalog(http);                         // le faux serveur envoie 3 produits
    expect(service.getAll().length).toBe(3);   // après : 3 produits
  });

  it('retrouve un produit par son id', () => {
    flushCatalog(http);
    expect(service.getById(2)?.name).toBe('Baskets');
    expect(service.getById(999)).toBeUndefined();   // id inconnu : rien
  });

  it('ajoute un produit seulement après la réponse du serveur', () => {
    flushCatalog(http);

    service.add({ name: 'Veste', description: '', category: 'Vêtements', price: 90, image: 'x', sizes: ['M'], shopId: 1 }).subscribe();
    expect(service.all().length).toBe(3);           // le serveur n'a pas encore répondu : toujours 3

    const requete = http.expectOne('/api/products');
    expect(requete.request.method).toBe('POST');    // le service a bien envoyé un POST
    requete.flush({ id: 16, name: 'Veste', description: '', category: 'Vêtements', price: 90, image: 'x', sizes: ['M'], shopId: 1 });

    expect(service.all().length).toBe(4);           // maintenant : 4
  });

  it('supprime un produit après la réponse du serveur', () => {
    flushCatalog(http);

    service.delete(1).subscribe();
    http.expectOne('/api/products/1').flush(null, { status: 204, statusText: 'No Content' });

    expect(service.getById(1)).toBeUndefined();
    expect(service.all().length).toBe(2);
  });

  it('ne change rien si le serveur refuse (403)', () => {
    flushCatalog(http);

    let erreurRecue = false;
    service.delete(1).subscribe({ error: () => erreurRecue = true });
    http.expectOne('/api/products/1').flush({ message: 'Accès refusé' }, { status: 403, statusText: 'Forbidden' });

    expect(erreurRecue).toBeTrue();
    expect(service.all().length).toBe(PRODUCTS.length);   // la liste est inchangée
  });
});
