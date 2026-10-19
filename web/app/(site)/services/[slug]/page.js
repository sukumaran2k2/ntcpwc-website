import { getService, getAllSlugs, imgUrl } from '@/lib/cms';
import { notFound } from 'next/navigation';
import Image from 'next/image';

export async function generateStaticParams() {
  const slugs = await getAllSlugs('services').catch(() => []);
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }) {
  const s = await getService(params.slug).catch(() => null);
  if (!s) return { title: 'Not Found' };
  return { title: s.seo?.metaTitle || s.name, description: s.seo?.metaDescription || s.summary };
}

export default async function ServiceDetailPage({ params }) {
  const s = await getService(params.slug).catch(() => null);
  if (!s) notFound();
  return (
    <div className="service-detail">
      <section className="page-hero">
        {s.tag && <span className="page-hero__tag">{s.tag}</span>}
        <h1>{s.name}</h1>
        {s.summary && <p>{s.summary}</p>}
      </section>
      <div className="container page-content">
        {s.coverImage && (
          <Image
            src={imgUrl(s.coverImage)}
            alt={s.name}
            width={1200}
            height={500}
            style={{ width: '100%', height: 'auto', borderRadius: 'var(--radius)', marginBottom: '2rem' }}
          />
        )}
        {s.body && <div className="rich-text" dangerouslySetInnerHTML={{ __html: s.body }} />}
      </div>
    </div>
  );
}
