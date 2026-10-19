import { getFacility, getAllSlugs, imgUrl } from '@/lib/cms';
import { notFound } from 'next/navigation';
import Image from 'next/image';

export async function generateStaticParams() {
  return (await getAllSlugs('facilities').catch(() => [])).map((slug) => ({ slug }));
}
export async function generateMetadata({ params }) {
  const f = await getFacility(params.slug).catch(() => null);
  if (!f) return { title: 'Not Found' };
  return { title: f.seo?.metaTitle || f.name, description: f.seo?.metaDescription || f.summary };
}
export default async function FacilityDetailPage({ params }) {
  const f = await getFacility(params.slug).catch(() => null);
  if (!f) notFound();
  return (
    <div className="facility-detail">
      <section className="page-hero">
        {f.category && <span className="page-hero__tag">{f.category}</span>}
        <h1>{f.name}</h1>
        {f.summary && <p>{f.summary}</p>}
      </section>
      <div className="container page-content">
        {f.coverImage && (
          <Image src={imgUrl(f.coverImage)} alt={f.name} width={1200} height={500}
            style={{ width: '100%', height: 'auto', borderRadius: 'var(--radius)', marginBottom: '2rem' }} />
        )}
        {f.specs?.length > 0 && (
          <table className="specs-table">
            <thead><tr><th>Specification</th><th>Value</th></tr></thead>
            <tbody>{f.specs.map((s, i) => <tr key={i}><td>{s.label}</td><td>{s.value}</td></tr>)}</tbody>
          </table>
        )}
        {f.body && <div className="rich-text" dangerouslySetInnerHTML={{ __html: f.body }} />}
        {f.images?.length > 1 && (
          <div className="image-gallery">
            {f.images.map((img, i) => (
              <Image key={i} src={imgUrl(img)} alt={`${f.name} ${i + 1}`} width={400} height={300} className="gallery-thumb" />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
