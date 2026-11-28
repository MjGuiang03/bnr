// Sample product data
export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  image: string;
  category: string;
  stock: number;
  featured: boolean;
}

export const products: Product[] = [
  {
    id: '1',
    name: 'Wireless Headphones',
    description: 'Premium wireless headphones with noise cancellation and 30-hour battery life.',
    price: 199.99,
    image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=500&h=500&fit=crop',
    category: 'Electronics',
    stock: 25,
    featured: true,
  },
  {
    id: '2',
    name: 'Smart Watch Pro',
    description: 'Advanced smartwatch with health monitoring and GPS capabilities.',
    price: 349.99,
    image: 'https://images.unsplash.com/photo-1546868871-7041f2a55e12?w=500&h=500&fit=crop',
    category: 'Electronics',
    stock: 18,
    featured: true,
  },
  {
    id: '3',
    name: 'Leather Backpack',
    description: 'Premium leather backpack with laptop compartment and premium craftsmanship.',
    price: 129.99,
    image: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=500&h=500&fit=crop',
    category: 'Accessories',
    stock: 32,
    featured: false,
  },
  {
    id: '4',
    name: 'Running Shoes',
    description: 'Lightweight running shoes with advanced cushioning technology.',
    price: 159.99,
    image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=500&h=500&fit=crop',
    category: 'Sports',
    stock: 40,
    featured: true,
  },
  {
    id: '5',
    name: 'Mechanical Keyboard',
    description: 'Tactile mechanical keyboard with RGB backlighting and premium key switches.',
    price: 149.99,
    image: 'https://images.unsplash.com/photo-1511467687858-23d96c32e4ae?w=500&h=500&fit=crop',
    category: 'Electronics',
    stock: 15,
    featured: false,
  },
  {
    id: '6',
    name: 'Sunglasses Classic',
    description: 'Classic style sunglasses with UV protection and polarized lenses.',
    price: 89.99,
    image: 'https://images.unsplash.com/photo-1572635196237-14b3f281503f?w=500&h=500&fit=crop',
    category: 'Accessories',
    stock: 55,
    featured: false,
  },
  {
    id: '7',
    name: 'Yoga Mat Premium',
    description: 'Extra-thick yoga mat with non-slip surface and carrying strap.',
    price: 59.99,
    image: 'https://images.unsplash.com/photo-1601925260368-ae2f83cf8b7f?w=500&h=500&fit=crop',
    category: 'Sports',
    stock: 28,
    featured: false,
  },
  {
    id: '8',
    name: 'Wireless Earbuds',
    description: 'True wireless earbuds with active noise cancellation and 24-hour battery.',
    price: 129.99,
    image: 'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=500&h=500&fit=crop',
    category: 'Electronics',
    stock: 60,
    featured: true,
  },
];