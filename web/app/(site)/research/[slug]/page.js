import { getResearchItem, getAllSlugs, imgUrl } from '@/lib/cms';
import { notFound } from 'next/navigation';
import Image from 'next/image';

export async function generateStaticParams() {
  return (await getAllSlugs('researches').catch(() => [])).map((slug) => ({ slug }));
}
export async function generateMetadata({ params }) {
  const r = await getResearchItem(params.slug).catch(() => null);
  if (!r) return { title: 'Not Found' };
  return { title: r.seo?.metaTitle || r.title, description: r.seo?.metaDescription || r.summary };
}
export default async function ResearchDetailPage({ params }) {
  const r = await getResearchItem(params.slug).catch(() => null);
  if (!r) notFound();
  return (
    <div className="research-detail">
      <section className="page-hero">
        <span className={`status-badge status-badge--${r.status}`}>{r.status}</span>
        <h1>{r.title}</h1>
        {r.summary && <p>{r.summary}</p>}
      </section>
      <div className="container page-content">
        {r.coverImage && (
          <Image src={imgUrl(r.coverImage)} alt={r.title} width={1200} height={500}
            style={{ width: '100%', height: 'auto', borderRadius: 'var(--radius)', marginBottom: '2rem' }} />
        )}
        {r.fundingAgency && <p className="detail-meta"><strong>Funding Agency:</strong> {r.fundingAgency}</p>}
        {r.team?.length > 0 && (
          <div className="detail-team">
            <h3>Team</h3>
            <ul>{r.team.map((p) => <li key={p.id}>{p.name}{p.designation ? ` — ${p.designation}` : ''}</li>)}</ul>
          </div>
        )}
        {r.body && <div className="rich-text" dangerouslySetInnerHTML={{ __html: r.body }} />}
      </div>
    </div>
  );
}
