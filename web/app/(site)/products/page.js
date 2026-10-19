import { getProducts, imgUrl } from '@/lib/cms';
import Image from 'next/image';
export const metadata = { title: 'Products', description: 'Technology products and solutions developed at NTCPWC.' };
export default async function ProductsPage() {
  const items = await getProducts().catch(() => []);
  return (
    <div className="products-page">
      <section className="page-hero"><h1>Products</h1></section>
      <div className="container">
        {items.length === 0 && <p className="empty-state">Products coming soon.</p>}
        <div className="card-grid">
          {items.map((p) => (
            <a key={p.id} href={`/products/${p.slug}`} className="card">
              {p.coverImage && <Image src={imgUrl(p.coverImage)} alt={p.name} width={400} height={240} className="card__image" />}
              <div className="card__body">
                {p.category && <span className="card__tag">{p.category}</span>}
                <h2 className="card__title">{p.name}</h2>
                {p.summary && <p className="card__summary">{p.summary}</p>}
              </div>
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}
