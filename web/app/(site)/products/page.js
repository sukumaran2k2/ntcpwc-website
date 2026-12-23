import Products from '@/views/Products';
import { getProducts, getProductCategories } from '@/lib/content';
import { pageMetadata } from '@/lib/metadata';

export const metadata = pageMetadata({
  title: "Products",
  description: "Indigenous technology solutions for India's ports and waterways — built entirely at IIT Madras.",
  path: '/products',
});

export default async function Page() {
  const [products, categories] = await Promise.all([getProducts(), getProductCategories()]);
  return <Products products={products} categories={categories} />;
}
