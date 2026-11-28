import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { Iproduct } from '../product.model';
import { Shop } from '../shop.model';
import { imageUrlValidator } from '../validators/image-url.validator';

export type ProductPayload = Omit<Iproduct, 'id'>;

/** Formulaire réactif réutilisable pour créer et modifier un produit. */
@Component({
  selector: 'app-product-editor',
  templateUrl: './product-editor.component.html'
})
export class ProductEditorComponent implements OnChanges {
  @Input() product: Iproduct | null = null;
  @Input() shops: Shop[] = [];
  @Input() categories: string[] = [];
  @Output() save = new EventEmitter<ProductPayload>();
  @Output() cancel = new EventEmitter<void>();

  readonly form = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(80)]],
    description: [''],
    category: ['Vêtements', Validators.required],
    price: [1, [Validators.required, Validators.min(0.01)]],
    image: ['', [Validators.required, imageUrlValidator]],
    sizesText: ['S, M, L'],
    shopId: [1, Validators.required]
  });

  constructor(private fb: FormBuilder) {}

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['product']) {
      const p = this.product;
      this.form.reset(p ? {
        name: p.name, description: p.description, category: p.category, price: p.price,
        image: p.image, sizesText: p.sizes.join(', '), shopId: p.shopId ?? this.shops[0]?.id ?? 1
      } : {
        name: '', description: '', category: 'Vêtements', price: 1, image: '',
        sizesText: 'S, M, L', shopId: this.shops[0]?.id ?? 1
      });
    }
    if (changes['shops'] && !this.product && this.shops.length && !this.form.value.shopId) {
      this.form.patchValue({ shopId: this.shops[0].id });
    }
  }

  submit(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    const value = this.form.getRawValue();
    const sizes = (value.sizesText ?? '').split(',').map(s => s.trim()).filter(Boolean);
    this.save.emit({
      name: (value.name ?? '').trim(), description: value.description ?? '',
      category: value.category ?? 'Vêtements', price: Number(value.price),
      image: (value.image ?? '').trim(), sizes: sizes.length ? sizes : ['Unique'],
      shopId: Number(value.shopId)
    });
  }
}
