import { getTraining, getAllSlugs, imgUrl } from '@/lib/cms';
import { notFound } from 'next/navigation';
export async function generateStaticParams() { return (await getAllSlugs('trainings').catch(() => [])).map(s => ({ slug: s })); }
export async function generateMetadata({ params }) {
  const t = await getTraining(params.slug).catch(() => null);
  if (!t) return { title: 'Not Found' };
  return { title: t.title, description: t.summary };
}
export default async function TrainingDetailPage({ params }) {
  const t = await getTraining(params.slug).catch(() => null);
  if (!t) notFound();
  return (
    <div className="training-detail">
      <section className="page-hero"><span className="badge">{t.type?.replace('_', ' ')}</span><h1>{t.title}</h1></section>
      <div className="container page-content">
        <div className="info-grid">
          {t.duration && <div><strong>Duration</strong><span>{t.duration}</span></div>}
          {t.fee && <div><strong>Fee</strong><span>₹{t.fee.toLocaleString('en-IN')}</span></div>}
          {t.startDate && <div><strong>Start Date</strong><span>{new Date(t.startDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</span></div>}
          {t.registrationDeadline && <div><strong>Register by</strong><span>{new Date(t.registrationDeadline).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</span></div>}
        </div>
        {t.eligibility && <div className="info-section"><h2>Eligibility</h2><p>{t.eligibility}</p></div>}
        {t.body && <div className="rich-text" dangerouslySetInnerHTML={{ __html: t.body }} />}
        {t.brochure && <a href={imgUrl(t.brochure)} className="btn btn--primary" download>Download Brochure</a>}
      </div>
    </div>
  );
}
