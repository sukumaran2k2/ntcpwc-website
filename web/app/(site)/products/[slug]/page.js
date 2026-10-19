import { getProduct, getAllSlugs, imgUrl } from '@/lib/cms';
import { notFound } from 'next/navigation';
import Image from 'next/image';
export async function generateStaticParams() { return (await getAllSlugs('products').catch(() => [])).map(s => ({ slug: s })); }
export async function generateMetadata({ params }) {
  const p = await getProduct(params.slug).catch(() => null);
  if (!p) return { title: 'Not Found' };
  return { title: p.seo?.metaTitle || p.name, description: p.seo?.metaDescription || p.summary };
}
export default async function ProductDetailPage({ params }) {
  const p = await getProduct(params.slug).catch(() => null);
  if (!p) notFound();
  return (
    <div className="product-detail">
      <section className="page-hero">{p.category && <span className="page-hero__tag">{p.category}</span>}<h1>{p.name}</h1></section>
      <div className="container page-content">
        {p.coverImage && <Image src={imgUrl(p.coverImage)} alt={p.name} width={1200} height={500} style={{ width: '100%', height: 'auto', borderRadius: 'var(--radius)', marginBottom: '2rem' }} />}
        {p.specs?.length > 0 && (
          <table className="specs-table">
            <thead><tr><th>Specification</th><th>Value</th></tr></thead>
            <tbody>{p.specs.map((s, i) => <tr key={i}><td>{s.label}</td><td>{s.value}</td></tr>)}</tbody>
          </table>
        )}
        {p.body && <div className="rich-text" dangerouslySetInnerHTML={{ __html: p.body }} />}
        {p.images?.length > 0 && (
          <div className="image-gallery">
            {p.images.map((img, i) => <Image key={i} src={imgUrl(img)} alt={`${p.name} ${i + 1}`} width={400} height={300} className="gallery-thumb" />)}
          </div>
        )}
        {p.brochure && <a href={imgUrl(p.brochure)} className="btn btn--primary" download>Download Brochure</a>}
      </div>
    </div>
  );
}
