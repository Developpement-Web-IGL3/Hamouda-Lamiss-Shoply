import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { ProductCardComponent } from './product-card.component';
import { FavoriteService } from '../favorite.service';
import { DtPipe } from '../dt.pipe';
import { PRODUCTS } from '../testing/fixtures';

/** Tests de la carte produit : on lui donne un produit (@Input) et on regarde ce qu'elle affiche. */
describe('ProductCardComponent', () => {
  let fixture: ComponentFixture<ProductCardComponent>;
  let page: HTMLElement;   // le HTML généré par le composant

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      declarations: [ProductCardComponent, DtPipe],
      imports: [RouterTestingModule, HttpClientTestingModule]
    }).compileComponents();

    fixture = TestBed.createComponent(ProductCardComponent);
    fixture.componentInstance.product = PRODUCTS[0];   // T-shirt blanc, 35 DT
    fixture.detectChanges();                           // Angular dessine la carte
    page = fixture.nativeElement;
  });

  it('affiche le nom, la catégorie et le prix du produit', () => {
    expect(page.querySelector('h3')?.textContent).toContain('T-shirt blanc');
    expect(page.querySelector('.badge')?.textContent).toContain('Vêtements');
    expect(page.querySelector('.price')?.textContent).toContain('35 DT');
  });

  it('ajoute le produit aux favoris quand on clique sur le cœur', () => {
    const favoris = TestBed.inject(FavoriteService);
    expect(favoris.isFavorite(1)).toBeFalse();

    (page.querySelector('.fav') as HTMLButtonElement).click();   // clic de l'utilisateur
    fixture.detectChanges();

    expect(favoris.isFavorite(1)).toBeTrue();
    expect(page.querySelector('.fav')?.classList).toContain('on');   // le cœur devient actif
  });
});
