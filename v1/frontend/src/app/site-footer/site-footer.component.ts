import { Component } from '@angular/core';
import { AuthService } from '../auth.service';

@Component({
  selector: 'app-site-footer',
  templateUrl: './site-footer.component.html',
  styleUrls: ['./site-footer.component.css']
})
export class SiteFooterComponent {
  readonly year = new Date().getFullYear();
  constructor(public auth: AuthService) {}
}
