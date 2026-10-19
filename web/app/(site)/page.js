import Home from '@/views/Home';
import { getHome } from '@/lib/content';
import { pageMetadata } from '@/lib/metadata';

export async function generateMetadata() {
  const { seo } = await getHome();
  if (!seo) return { alternates: { canonical: '/' } };
  const metadata = pageMetadata({ ...seo, path: '/' });
  return seo.title ? { ...metadata, title: { absolute: seo.title } } : metadata;
}

export default async function Page() {
  const { slides, features, facilities, clients, faqs } = await getHome();
  return <Home slides={slides} features={features} facilities={facilities} clients={clients} faqs={faqs} />;
}
