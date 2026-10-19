import { getPrograms } from '@/lib/cms';
export const metadata = { title: 'Programs', description: 'Academic programs at NTCPWC for aspiring maritime and coastal engineers.' };
export default async function ProgramsPage() {
  const items = await getPrograms().catch(() => []);
  return (
    <div className="programs-page">
      <section className="page-hero"><h1>Academic Programs</h1></section>
      <div className="container">
        {items.length === 0 && <p className="empty-state">Programs coming soon.</p>}
        <div className="card-grid">
          {items.map((p) => (
            <div key={p.id} className="card">
              <div className="card__body">
                <span className="card__tag">{p.level}</span>
                <h2 className="card__title">{p.title}</h2>
                {p.duration && <p className="card__meta">Duration: {p.duration}</p>}
                {p.seats && <p className="card__meta">Seats: {p.seats}</p>}
                {p.summary && <p className="card__summary">{p.summary}</p>}
                {p.brochure && <a href={`${process.env.NEXT_PUBLIC_STRAPI_URL}${p.brochure.url}`} className="btn btn--sm" download>Brochure</a>}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
