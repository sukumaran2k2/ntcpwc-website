import { getJobOpenings } from '@/lib/cms';
export const metadata = { title: 'Careers', description: 'Job openings and career opportunities at NTCPWC, IIT Madras.' };
export default async function CareersPage() {
  const jobs = await getJobOpenings().catch(() => []);
  const open = jobs.filter(j => j.isOpen);
  const closed = jobs.filter(j => !j.isOpen);
  return (
    <div className="careers-page">
      <section className="page-hero"><h1>Careers</h1><p>Join NTCPWC and contribute to India's maritime future.</p></section>
      <div className="container">
        {jobs.length === 0 && <p className="empty-state">No openings at the moment. Check back soon.</p>}
        {open.length > 0 && (
          <div className="jobs-section">
            <h2 className="section-heading">Current Openings</h2>
            {open.map((j) => <JobCard key={j.id} job={j} />)}
          </div>
        )}
        {closed.length > 0 && (
          <div className="jobs-section jobs-section--closed">
            <h2 className="section-heading">Closed Positions</h2>
            {closed.map((j) => <JobCard key={j.id} job={j} closed />)}
          </div>
        )}
      </div>
    </div>
  );
}

function JobCard({ job, closed }) {
  return (
    <div className={`job-card ${closed ? 'job-card--closed' : ''}`}>
      <div className="job-card__header">
        <div>
          <h3 className="job-card__title">{job.title}</h3>
          <p className="job-card__dept">{job.department} · {job.type?.replace('_', ' ')}</p>
        </div>
        <span className={`badge ${closed ? 'badge--closed' : 'badge--open'}`}>{closed ? 'Closed' : 'Open'}</span>
      </div>
      <div className="job-card__details">
        {job.qualification && <p><strong>Qualification:</strong> {job.qualification}</p>}
        {job.experience && <p><strong>Experience:</strong> {job.experience}</p>}
        {job.salary && <p><strong>Salary:</strong> {job.salary}</p>}
        {job.vacancies && <p><strong>Vacancies:</strong> {job.vacancies}</p>}
        {job.deadline && <p><strong>Apply by:</strong> {new Date(job.deadline).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</p>}
      </div>
      {!closed && job.applicationLink && (
        <a href={job.applicationLink} target="_blank" rel="noreferrer" className="btn btn--primary">Apply Now</a>
      )}
    </div>
  );
}
