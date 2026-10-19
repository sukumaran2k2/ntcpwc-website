import Media from '@/views/Media';
import { getArticles } from '@/lib/content';
import { pageMetadata } from '@/lib/metadata';

export const metadata = pageMetadata({
  title: "Media",
  description: "Press coverage, official releases, video features and recognitions from across India's maritime sector.",
  path: '/media',
});

export default async function Page() {
  return <Media articles={await getArticles()} />;
}
