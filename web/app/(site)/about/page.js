import { getAboutPage, imgUrl } from '@/lib/cms';
import Image from 'next/image';

export async function generateMetadata() {
  const page = await getAboutPage().catch(() => null);
  return {
    title: 'About',
    description: page?.seo?.metaDescription || 'About NTCPWC — National Technology Centre for Ports, Waterways and Coasts at IIT Madras.',
  };
}

export default async function AboutPage() {
  const page = await getAboutPage().catch(() => null);
  return (
    <div className="about-page">
      <section className="page-hero">
        <h1>{page?.title || 'About NTCPWC'}</h1>
      </section>
      <div className="container page-content">
        {page?.coverImage && (
          <div style={{ marginBottom: '2rem' }}>
            <Image
              src={imgUrl(page.coverImage)}
              alt="NTCPWC"
              width={1200}
              height={500}
              style={{ width: '100%', height: 'auto', borderRadius: 'var(--radius)' }}
            />
          </div>
        )}
        {page?.vision && (
          <div className="highlight-box">
            <h2>Vision</h2>
            <p>{page.vision}</p>
          </div>
        )}
        {page?.mission && (
          <div className="highlight-box">
            <h2>Mission</h2>
            <p>{page.mission}</p>
          </div>
        )}
        {page?.body && <div className="rich-text" dangerouslySetInnerHTML={{ __html: page.body }} />}
        {!page && <p className="empty-state">About page content coming soon.</p>}
      </div>
    </div>
  );
}
