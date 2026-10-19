import { getFacilities, imgUrl } from '@/lib/cms';
import Image from 'next/image';

export const metadata = {
  title: 'Facilities',
  description: 'World-class research and testing facilities at NTCPWC for coastal and hydraulic engineering.',
};

export default async function FacilitiesPage() {
  const items = await getFacilities().catch(() => []);
  return (
    <div className="facilities-page">
      <section className="page-hero"><h1>Facilities</h1></section>
      <div className="container" style={{ padding: '3rem 2rem' }}>
        {items.length === 0 && <p className="empty-state">Facilities coming soon.</p>}
        <div className="card-grid">
          {items.map((f) => (
            <a key={f.id} href={`/facilities/${f.slug}`} className="card">
              {f.coverImage && <Image src={imgUrl(f.coverImage)} alt={f.name} width={400} height={240} className="card__image" />}
              <div className="card__body">
                {f.category && <span className="card__tag">{f.category}</span>}
                <h2 className="card__title">{f.name}</h2>
                {f.summary && <p className="card__summary">{f.summary}</p>}
              </div>
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}
