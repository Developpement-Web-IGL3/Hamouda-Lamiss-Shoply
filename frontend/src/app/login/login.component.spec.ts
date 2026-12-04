import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { LoginComponent } from './login.component';
import { CLIENT } from '../testing/fixtures';

/** Tests de la page de connexion : on remplit le formulaire, on simule la réponse de l'API. */
describe('LoginComponent', () => {
  let component: LoginComponent;
  let fixture: ComponentFixture<LoginComponent>;
  let http: HttpTestingController;
  let aller: jasmine.Spy;   // espion : remplace la vraie navigation pour voir où on va

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      declarations: [LoginComponent],
      imports: [RouterTestingModule, FormsModule, HttpClientTestingModule]
    }).compileComponents();

    aller = spyOn(TestBed.inject(Router), 'navigateByUrl');
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(LoginComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('affiche le titre de la page', () => {
    expect(fixture.nativeElement.querySelector('h1').textContent).toContain('Se connecter');
  });

  it('connecte l\'utilisateur et le redirige vers l\'accueil', async () => {
    component.email = 'sami@test.tn';
    component.password = 'secret1';

    const envoi = component.save();   // lance la connexion...
    http.expectOne('/api/auth/login').flush({ token: 'jeton', user: CLIENT });   // ...le faux serveur accepte
    await envoi;

    expect(component.success).toBeTrue();
    expect(aller).toHaveBeenCalledWith('/home-page');
  });

  it('affiche l\'erreur du serveur si le mot de passe est faux', async () => {
    component.email = 'sami@test.tn';
    component.password = 'faux';

    const envoi = component.save();
    http.expectOne('/api/auth/login').flush({ message: 'E-mail ou mot de passe incorrect.' }, { status: 401, statusText: 'Unauthorized' });
    await envoi;

    expect(component.success).toBeFalse();
    expect(component.message).toContain('incorrect');
    expect(aller).not.toHaveBeenCalled();   // pas de redirection
  });
});
