export interface Iproduct {
  id: number;
  description: string;
  name: string;
  category: string;
  price: number;
  image: string;
  sizes: string[];
  shopId?: number;
}
