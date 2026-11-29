import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { ProductEditorComponent, ProductPayload } from './product-editor.component';
import { PRODUCTS, SHOPS } from '../testing/fixtures';

describe('ProductEditorComponent', () => {
  let fixture: ComponentFixture<ProductEditorComponent>;
  let component: ProductEditorComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ReactiveFormsModule],
      declarations: [ProductEditorComponent],
      schemas: [NO_ERRORS_SCHEMA]
    }).compileComponents();
    fixture = TestBed.createComponent(ProductEditorComponent);
    component = fixture.componentInstance;
    component.shops = SHOPS;
    component.categories = ['Vêtements'];
    component.ngOnChanges({ product: { currentValue: null, previousValue: undefined, firstChange: true, isFirstChange: () => true } });
    fixture.detectChanges();
  });

  it('is invalid when the name is empty or the image URL is not http(s)', () => {
    expect(component.form.valid).toBeFalse();
    component.form.patchValue({ name: 'Veste', image: 'ftp://x.tn/a.png' });
    expect(component.form.controls.image.errors).toEqual({ imageUrl: true });
    component.form.patchValue({ image: 'https://x.tn/a.png' });
    expect(component.form.valid).toBeTrue();
  });

  it('emits a clean payload (trimmed text, parsed sizes, numeric price) on submit', () => {
    let payload: ProductPayload | undefined;
    component.save.subscribe(p => payload = p);
    component.form.patchValue({ name: '  Veste  ', price: 89.9, image: 'https://x.tn/a.png', sizesText: 'S, M , ,L', shopId: 2 });
    component.submit();
    expect(payload).toEqual(jasmine.objectContaining({ name: 'Veste', price: 89.9, sizes: ['S', 'M', 'L'], shopId: 2 }));
  });

  it('does not emit an invalid form', () => {
    let emitted = false;
    component.save.subscribe(() => emitted = true);
    component.submit();
    expect(emitted).toBeFalse();
  });

  it('prefills the form when editing an existing product', () => {
    component.product = PRODUCTS[0];
    component.ngOnChanges({ product: { currentValue: PRODUCTS[0], previousValue: null, firstChange: false, isFirstChange: () => false } });
    expect(component.form.value.name).toBe('T-shirt blanc');
    expect(component.form.value.sizesText).toBe('S, M, L');
  });
});
