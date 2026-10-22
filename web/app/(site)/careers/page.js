import Careers from '@/views/Careers';
import { getJobs, getSiteSettings } from '@/lib/content';
import { pageMetadata } from '@/lib/metadata';

export const metadata = pageMetadata({
  title: "Careers",
  description: "Build the technology that powers India's ports, waterways and coasts — from IIT Madras.",
  path: '/careers',
});

export default async function Page() {
  const [jobs, settings] = await Promise.all([getJobs(), getSiteSettings()]);
  return <Careers jobs={jobs} careersEmail={settings.careersEmail} />;
}
