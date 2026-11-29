import { APP_INITIALIZER, NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { ProductEditorComponent } from './product-editor/product-editor.component';
import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';
import { HomePageComponent } from './home-page/home-page.component';
import { SiteHeaderComponent } from './site-header/site-header.component';
import { SiteFooterComponent } from './site-footer/site-footer.component';
import { LoginComponent } from './login/login.component';
import { RegsiterComponent } from './regsiter/regsiter.component';
import { CatalogComponent } from './catalog/catalog.component';
import { ContactUsComponent } from './contact-us/contact-us.component';
import { PaiementComponent } from './paiement/paiement.component';
import { PanierComponent } from './panier/panier.component';
import { ShopsComponent } from './shops/shops.component';
import { ShopDetailComponent } from './shop-detail/shop-detail.component';
import { ProductDetailComponent } from './product-detail/product-detail.component';
import { FavoritesComponent } from './favorites/favorites.component';
import { ProfileComponent } from './profile/profile.component';
import { OrdersComponent } from './orders/orders.component';
import { AdminComponent } from './admin/admin.component';
import { NotFoundComponent } from './not-found/not-found.component';
import { ProductCardComponent } from './product-card/product-card.component';
import { ToastComponent } from './toast/toast.component';
import { DtPipe } from './dt.pipe';
import { ImgFallbackDirective } from './img-fallback.directive';
import { AuthService } from './auth.service';
import { authInterceptor, errorInterceptor } from './interceptors';

@NgModule({
  declarations: [
    AppComponent,
    HomePageComponent,
    SiteHeaderComponent,
    SiteFooterComponent,
    LoginComponent,
    RegsiterComponent,
    CatalogComponent,
    ContactUsComponent,
    PaiementComponent,
    PanierComponent,
    ShopsComponent,
    ShopDetailComponent,
    ProductDetailComponent,
    FavoritesComponent,
    ProfileComponent,
    OrdersComponent,
    AdminComponent,
    NotFoundComponent,
    ProductCardComponent,
    ToastComponent,
    DtPipe,
    ImgFallbackDirective,
    ProductEditorComponent
  ],
  imports: [BrowserModule, AppRoutingModule, FormsModule, ReactiveFormsModule, CommonModule],
  providers: [
    provideHttpClient(withInterceptors([authInterceptor, errorInterceptor])),
    // Au démarrage, relit le profil depuis l'API si une session existe (sans bloquer l'affichage).
    { provide: APP_INITIALIZER, multi: true, deps: [AuthService], useFactory: (auth: AuthService) => () => auth.refresh() }
  ],
  bootstrap: [AppComponent]
})
export class AppModule { }
