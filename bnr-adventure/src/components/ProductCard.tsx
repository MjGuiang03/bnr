import Image from 'next/image';
import { Product } from '@/lib/products';

interface ProductCardProps {
  product: Product;
}

export default function ProductCard({ product }: ProductCardProps) {
  return (
    <div className="bg-white rounded-xl shadow-md overflow-hidden hover:shadow-lg transition-shadow group flex flex-col justify-between">
      <div>
        <div className="relative aspect-square overflow-hidden bg-gray-100">
          <Image
            src={product.image}
            alt={product.name}
            fill
            className="object-cover group-hover:scale-105 transition-transform duration-300"
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
          />
          {product.featured && (
            <span className="absolute top-3 left-3 bg-green-600 text-white text-xs font-bold px-3 py-1 rounded-full">
              Featured
            </span>
          )}
        </div>

        <div className="p-4">
          <div className="text-xs font-medium text-green-600 uppercase tracking-wider mb-1">
            {product.category}
          </div>
          <h3 className="font-semibold text-gray-900 group-hover:text-green-600 transition-colors line-clamp-1">
            {product.name}
          </h3>
          <p className="text-sm text-gray-500 mt-1 line-clamp-2">
            {product.description}
          </p>
        </div>
      </div>

      <div className="p-4 pt-0 flex items-center justify-between mt-auto">
        <span className="text-lg font-bold text-gray-900">
          ₱{product.price.toLocaleString()}
        </span>
        <span className="text-xs text-gray-500">
          Stock: {product.stock}
        </span>
      </div>
    </div>
  );
}
