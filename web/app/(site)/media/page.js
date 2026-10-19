import { getNews } from '@/lib/cms';
import Image from 'next/image';
import { imgUrl } from '@/lib/cms';
export const metadata = { title: 'News & Media', description: 'Latest news, events and announcements from NTCPWC.' };
export default async function MediaPage() {
  const items = await getNews().catch(() => []);
  const categories = [...new Set(items.map(n => n.category))];
  return (
    <div className="media-page">
      <section className="page-hero"><h1>News &amp; Media</h1></section>
      <div className="container">
        {items.length === 0 && <p className="empty-state">News coming soon.</p>}
        <div className="news-grid">
          {items.map((n) => (
            <article key={n.id} className="news-card">
              {n.coverImage && <Image src={imgUrl(n.coverImage)} alt={n.title} width={400} height={220} className="news-card__image" />}
              <div className="news-card__body">
                <div className="news-card__meta">
                  <span className="news-card__category">{n.category?.replace('_', ' ')}</span>
                  <span className="news-card__date">{new Date(n.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                </div>
                <h2 className="news-card__title">{n.title}</h2>
                {n.summary && <p className="news-card__summary">{n.summary}</p>}
                {n.externalLink && <a href={n.externalLink} target="_blank" rel="noreferrer" className="news-card__link">Read more →</a>}
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}
