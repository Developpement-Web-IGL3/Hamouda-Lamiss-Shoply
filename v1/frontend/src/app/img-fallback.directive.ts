import { Directive, HostListener, ElementRef, inject } from '@angular/core';

const PLACEHOLDER = 'data:image/svg+xml;utf8,' + encodeURIComponent(
  "<svg xmlns='http://www.w3.org/2000/svg' width='600' height='600' viewBox='0 0 600 600'>" +
  "<rect width='100%' height='100%' fill='#f1e9e3'/>" +
  "<g fill='none' stroke='#b9a79a' stroke-width='10' stroke-linecap='round' stroke-linejoin='round'>" +
  "<rect x='200' y='220' width='200' height='160' rx='18'/><circle cx='262' cy='282' r='16'/><path d='M210 365l60-58 45 40 30-26 45 44'/></g>" +
  "<text x='50%' y='450' text-anchor='middle' font-family='sans-serif' font-size='24' fill='#9a8a7f'>Image indisponible</text></svg>");

/** S'applique à toutes les <img> : remplace une image cassée par un visuel neutre (une seule fois, sans boucle). */
@Directive({ selector: 'img' })
export class ImgFallbackDirective {
  private readonly el = inject<ElementRef<HTMLImageElement>>(ElementRef);
  private failed = false;

  @HostListener('error')
  onError(): void {
    if (this.failed) return;
    this.failed = true;
    this.el.nativeElement.src = PLACEHOLDER;
  }
}
