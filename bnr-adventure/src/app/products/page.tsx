import ProductCard from '@/components/ProductCard';

export default async function ProductsPage() {
  const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || ''}/api/products`, {
    next: { revalidate: 3600 },
  });
  const products = await res.json();

  const categories = Array.from(new Set<string>(products.map((p: any) => p.category)));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">All Products</h1>

      <div className="flex gap-4 mb-8 border-b pb-4">
        <button className="px-4 py-2 bg-primary-600 text-white rounded-md">All</button>
        {categories.map((category: string) => (
          <button
            key={category}
            className="px-4 py-2 text-gray-600 hover:text-primary-600 transition-colors"
          >
            {category}
          </button>
        ))}
      </div>

      <div className="grid sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
        {products.map((product: any) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </div>
  );
}