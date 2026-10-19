import { getServices, imgUrl } from '@/lib/cms';
import Image from 'next/image';

export const metadata = {
  title: 'Services',
  description: 'NTCPWC provides expert technical services for ports, waterways and coastal engineering including DPR, hydraulic modelling, EIA and more.',
};

export default async function ServicesPage() {
  const services = await getServices().catch(() => []);
  return (
    <div className="services-page">
      <section className="page-hero">
        <h1>Our Services</h1>
        <p>Expert technical consultancy and research services for maritime infrastructure.</p>
      </section>
      <div className="container" style={{ padding: '3rem 2rem' }}>
        {services.length === 0 && <p className="empty-state">Services coming soon.</p>}
        <div className="card-grid">
          {services.map((s) => (
            <a key={s.id} href={`/services/${s.slug}`} className="card">
              {s.coverImage && (
                <Image src={imgUrl(s.coverImage)} alt={s.name} width={400} height={220} className="card__image" />
              )}
              <div className="card__body">
                {s.tag && <span className="card__tag">{s.tag}</span>}
                <h2 className="card__title">{s.name}</h2>
                {s.summary && <p className="card__summary">{s.summary}</p>}
              </div>
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}
