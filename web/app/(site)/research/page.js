import { getResearch } from '@/lib/cms';

export const metadata = {
  title: 'Research',
  description: 'Research projects and publications at NTCPWC covering coastal engineering, hydraulics, port design and more.',
};

export default async function ResearchPage() {
  const items = await getResearch().catch(() => []);
  return (
    <div className="research-page">
      <section className="page-hero"><h1>Research</h1></section>
      <div className="container" style={{ padding: '3rem 2rem' }}>
        {items.length === 0 && <p className="empty-state">Research projects coming soon.</p>}
        <div className="research-list">
          {items.map((r) => (
            <a key={r.id} href={`/research/${r.slug}`} className="research-card">
              <div className="research-card__meta">
                <span className={`status-badge status-badge--${r.status}`}>{r.status?.replace('_', ' ')}</span>
                {r.domain && <span className="research-card__domain">{r.domain}</span>}
              </div>
              <h2 className="research-card__title">{r.title}</h2>
              {r.summary && <p className="research-card__summary">{r.summary}</p>}
              {(r.startYear || r.endYear) && (
                <p className="research-card__years">{r.startYear}{r.endYear ? ` – ${r.endYear}` : ' – Present'}</p>
              )}
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}
