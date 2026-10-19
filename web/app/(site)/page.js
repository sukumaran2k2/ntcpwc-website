import { getHomePage, getServices, getNews } from '@/lib/cms';

export async function generateMetadata() {
  const page = await getHomePage().catch(() => null);
  return {
    title: page?.seo?.metaTitle || 'NTCPWC — National Technology Centre for Ports, Waterways and Coasts',
    description: page?.seo?.metaDescription || 'Premier research, consultancy and training institution at IIT Madras for ports, waterways and coastal engineering.',
  };
}

export default async function HomePage() {
  const [page, services, news] = await Promise.all([
    getHomePage().catch(() => null),
    getServices().catch(() => []),
    getNews({ 'pagination[pageSize]': '4' }).catch(() => []),
  ]);

  const announcement = page?.announcementActive ? page?.announcementBanner : null;

  return (
    <div className="home-page">
      {announcement && (
        <div className="announcement-banner">
          <span>📢</span> {announcement}
        </div>
      )}

      <section className="hero">
        <div className="hero__content">
          <h1 className="hero__title">
            {page?.heroTitle || 'National Technology Centre for Ports, Waterways and Coasts'}
          </h1>
          <p className="hero__subtitle">
            {page?.heroSubtitle || 'Premier research, consultancy and training institution at IIT Madras.'}
          </p>
          <div className="hero__cta">
            <a href="/services" className="btn btn--primary">Our Services</a>
            <a href="/about" className="btn btn--outline" style={{ color: '#fff', borderColor: 'rgba(255,255,255,.7)' }}>About NTCPWC</a>
          </div>
        </div>
      </section>

      {services.length > 0 && (
        <section className="section">
          <div className="container">
            <h2 className="section__title">Our Services</h2>
            <div className="card-grid">
              {services.slice(0, 6).map((s) => (
                <a key={s.id} href={`/services/${s.slug}`} className="card">
                  <div className="card__body">
                    {s.tag && <span className="card__tag">{s.tag}</span>}
                    <h3 className="card__title">{s.name}</h3>
                    {s.summary && <p className="card__summary">{s.summary}</p>}
                  </div>
                </a>
              ))}
            </div>
            <div style={{ textAlign: 'center', marginTop: '2rem' }}>
              <a href="/services" className="btn btn--outline">All Services →</a>
            </div>
          </div>
        </section>
      )}

      {news.length > 0 && (
        <section className="section" style={{ background: 'var(--clr-bg-alt)' }}>
          <div className="container">
            <h2 className="section__title">Latest News</h2>
            <div className="news-list">
              {news.map((n) => (
                <article key={n.id} className="news-item">
                  <span className="news-item__date">
                    {new Date(n.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </span>
                  <span className="news-item__category">{n.category?.replace('_', ' ')}</span>
                  <h3 className="news-item__title">{n.title}</h3>
                  {n.summary && <p className="news-item__summary">{n.summary}</p>}
                </article>
              ))}
            </div>
            <div style={{ textAlign: 'center', marginTop: '2rem' }}>
              <a href="/media" className="btn btn--outline">All News →</a>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
