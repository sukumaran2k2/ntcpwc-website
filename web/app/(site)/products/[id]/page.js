import { notFound } from 'next/navigation';
import ProductDetail from '@/views/ProductDetail';
import { getProduct } from '@/lib/content';
import { pageMetadata } from '@/lib/metadata';

export async function generateMetadata({ params }) {
  const { id } = await params;
  const product = await getProduct(id);
  return product ? pageMetadata({ ...product.seo, path: `/products/${id}` }) : {};
}

export default async function Page({ params }) {
  const { id } = await params;
  const product = await getProduct(id);
  if (!product) notFound();
  return <ProductDetail product={product} />;
}
