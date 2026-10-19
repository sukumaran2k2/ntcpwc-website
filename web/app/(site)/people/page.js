import { getPeople, imgUrl } from '@/lib/cms';
import Image from 'next/image';
export const metadata = { title: 'People', description: 'Faculty, scientists and staff at NTCPWC.' };
const GROUP_ORDER = ['leadership', 'faculty', 'scientist', 'engineer', 'staff', 'phd_scholar', 'project_staff'];
const GROUP_LABELS = { leadership: 'Leadership', faculty: 'Faculty', scientist: 'Scientists', engineer: 'Engineers', staff: 'Staff', phd_scholar: 'PhD Scholars', project_staff: 'Project Staff' };
export default async function PeoplePage() {
  const people = await getPeople().catch(() => []);
  const groups = {};
  GROUP_ORDER.forEach(g => { groups[g] = people.filter(p => p.group === g); });
  return (
    <div className="people-page">
      <section className="page-hero"><h1>Our People</h1></section>
      <div className="container">
        {people.length === 0 && <p className="empty-state">People directory coming soon.</p>}
        {GROUP_ORDER.map(g => groups[g]?.length > 0 && (
          <section key={g} className="people-group">
            <h2 className="group-heading">{GROUP_LABELS[g]}</h2>
            <div className="people-grid">
              {groups[g].map(p => (
                <div key={p.id} className="person-card">
                  <div className="person-card__photo">
                    {p.photo ? <Image src={imgUrl(p.photo)} alt={p.name} width={120} height={120} className="person-card__img" /> : <div className="person-card__placeholder">{p.name[0]}</div>}
                  </div>
                  <div className="person-card__info">
                    <h3 className="person-card__name">{p.name}</h3>
                    {p.designation && <p className="person-card__role">{p.designation}</p>}
                    {p.email && <a href={`mailto:${p.email}`} className="person-card__email">{p.email}</a>}
                  </div>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
