import Image from 'next/image';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { ShoppingCart, Star } from 'lucide-react';

async function getProduct(id: string) {
  const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || ''}/api/products/${id}`, {
    next: { revalidate: 3600 },
  });
  if (!res.ok) {
    return null;
  }
  return res.json();
}

export async function generateStaticParams() {
  const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || ''}/api/products`);
  const products = await res.json();
  return products.map((product: any) => ({
    id: product.id,
  }));
}

export default async function ProductDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const product = await getProduct(params.id);

  if (!product) {
    notFound();
  }

  return (
    <>
      <div className="bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <Link
            href="/products"
            className="text-gray-600 hover:text-primary-600 mb-6 inline-flex items-center gap-2"
          >
            ← Back to Products
          </Link>

          <div className="grid md:grid-cols-2 gap-12">
            <div className="relative aspect-square bg-gray-100 rounded-lg overflow-hidden">
              <Image
                src={product.image}
                alt={product.name}
                fill
                className="object-cover"
                sizes="(max-width: 768px) 100vw, (50vw)"
              />
            </div>

            <div className="flex flex-col justify-center">
              <div className="flex items-center gap-2 mb-4">
                <div className="flex items-center">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="w-5 h-5 fill-yellow-400 text-yellow-400" />
                  ))}
                </div>
                <span className="text-gray-600">(5.0)</span>
              </div>

              <h1 className="text-3xl font-bold text-gray-900 mb-4">
                {product.name}
              </h1>

              <p className="text-4xl font-bold text-primary-600 mb-6">
                ${product.price.toFixed(2)}
              </p>

              <p className="text-gray-600 mb-8 leading-relaxed">
                {product.description}
              </p>

              <div className="space-y-2 mb-8">
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <input
                    type="number"
                    defaultValue={1}
                    min={1}
                    max={product.stock}
                    className="w-20 border rounded-md px-3 py-2"
                  />
                  <span>Available: {product.stock}</span>
                </div>
                <p className="text-sm text-gray-600">
                  {product.stock > 10
                    ? 'In stock — ships within 24 hours'
                    : 'Low stock — order soon!'}
                </p>
              </div>

              <div className="flex gap-4">
                <button className="flex-1 bg-primary-600 text-white py-3 rounded-md hover:bg-primary-700 transition-colors font-semibold flex items-center justify-center gap-2">
                  <ShoppingCart className="w-5 h-5" />
                  Add to Cart
                </button>
                <button className="p-3 border rounded-md hover:bg-gray-50 transition-colors">
                  ♥
                </button>
              </div>
            </div>
          </div>

          <div className="mt-16">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Description</h2>
            <p className="text-gray-600 leading-relaxed">
              This premium product comes with a 1-year warranty and free shipping. We pride
              ourselves on quality craftsmanship and customer satisfaction. Our dedicated
              support team is ready to help you with any questions or concerns.
            </p>
          </div>
        </div>
      </div>
    </>
  );
}