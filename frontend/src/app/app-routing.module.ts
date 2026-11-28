import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { HomePageComponent } from './home-page/home-page.component';
import { LoginComponent } from './login/login.component';
import { RegsiterComponent } from './regsiter/regsiter.component';
import { CatalogComponent } from './catalog/catalog.component';
import { PaiementComponent } from './paiement/paiement.component';
import { ContactUsComponent } from './contact-us/contact-us.component';
import { PanierComponent } from './panier/panier.component';
import { ShopsComponent } from './shops/shops.component';
import { ShopDetailComponent } from './shop-detail/shop-detail.component';
import { ProductDetailComponent } from './product-detail/product-detail.component';
import { FavoritesComponent } from './favorites/favorites.component';
import { ProfileComponent } from './profile/profile.component';
import { OrdersComponent } from './orders/orders.component';
import { AdminComponent } from './admin/admin.component';
import { NotFoundComponent } from './not-found/not-found.component';
import { adminGuard, authGuard } from './guards';

const routes: Routes = [
  { path: '', redirectTo: 'home-page', pathMatch: 'full' },
  { path: 'home-page', component: HomePageComponent, title: 'Shoply - Accueil' },
  { path: 'login', component: LoginComponent, title: 'Shoply - Connexion' },
  { path: 'register', component: RegsiterComponent, title: 'Shoply - Inscription' },
  { path: 'catalog', component: CatalogComponent, title: 'Shoply - Catalogue' },
  { path: 'shops', component: ShopsComponent, title: 'Shoply - Boutiques' },
  { path: 'shops/:id', component: ShopDetailComponent, title: 'Shoply - Détail boutique' },
  { path: 'products/:id', component: ProductDetailComponent, title: 'Shoply - Produit' },
  { path: 'favorites', component: FavoritesComponent, title: 'Shoply - Favoris' },
  { path: 'panier', component: PanierComponent, title: 'Shoply - Panier' },
  { path: 'contact-us', component: ContactUsComponent, title: 'Shoply - Contact' },
  // Pages réservées aux utilisateurs connectés
  { path: 'profile', component: ProfileComponent, canActivate: [authGuard], title: 'Shoply - Mon profil' },
  { path: 'orders', component: OrdersComponent, canActivate: [authGuard], title: 'Shoply - Mes commandes' },
  { path: 'paiement', component: PaiementComponent, canActivate: [authGuard], title: 'Shoply - Paiement' },
  // Réservée aux administrateurs
  { path: 'admin', component: AdminComponent, canActivate: [adminGuard], title: 'Shoply - Administration' },
  // doit rester en dernier
  { path: '**', component: NotFoundComponent, title: 'Shoply - Page introuvable' }
];

@NgModule({
  imports: [RouterModule.forRoot(routes, { scrollPositionRestoration: 'top', anchorScrolling: 'enabled' })],
  exports: [RouterModule]
})
export class AppRoutingModule {}
