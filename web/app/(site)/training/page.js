import { getTrainings } from '@/lib/cms';

export const metadata = {
  title: 'Training',
  description: 'Training programs and workshops at NTCPWC for maritime and coastal engineering professionals.',
};

export default async function TrainingPage() {
  const items = await getTrainings().catch(() => []);
  return (
    <div className="training-page">
      <section className="page-hero"><h1>Training Programs</h1></section>
      <div className="container" style={{ padding: '3rem 2rem' }}>
        {items.length === 0 && <p className="empty-state">Training programs coming soon.</p>}
        <div className="card-grid">
          {items.map((t) => (
            <a key={t.id} href={`/training/${t.slug}`} className="card">
              <div className="card__body">
                <span className="card__tag">{t.type?.replace('_', ' ')}</span>
                <h2 className="card__title">{t.title}</h2>
                {t.duration && <p className="card__meta">Duration: {t.duration}</p>}
                {t.startDate && <p className="card__meta">Start: {new Date(t.startDate).toLocaleDateString('en-IN')}</p>}
                {t.fee && <p className="card__meta">Fee: ₹{Number(t.fee).toLocaleString('en-IN')}</p>}
                <span className={`badge ${t.registrationOpen ? 'badge--open' : 'badge--closed'}`}>
                  {t.registrationOpen ? 'Registration Open' : 'Closed'}
                </span>
              </div>
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}
