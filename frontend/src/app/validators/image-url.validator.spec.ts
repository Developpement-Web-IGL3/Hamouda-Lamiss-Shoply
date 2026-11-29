import { FormControl } from '@angular/forms';
import { imageUrlValidator } from './image-url.validator';

describe('imageUrlValidator', () => {
  const check = (value: string) => imageUrlValidator(new FormControl(value));

  it('accepts http(s) URLs and local asset paths', () => {
    expect(check('https://images.unsplash.com/photo-1?w=500')).toBeNull();
    expect(check('http://exemple.tn/a.png')).toBeNull();
    expect(check('assets/robe-noire.webp')).toBeNull();
    expect(check('/assets/robe-noire.webp')).toBeNull();
  });

  it('rejects other schemes and plain text', () => {
    expect(check('javascript:alert(1)')).toEqual({ imageUrl: true });
    expect(check('pas une url')).toEqual({ imageUrl: true });
  });

  it('leaves empty values to Validators.required', () => {
    expect(check('')).toBeNull();
  });
});
