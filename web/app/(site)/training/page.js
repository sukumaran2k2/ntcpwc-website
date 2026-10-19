import Training from '@/views/Training';
import { getTrainings } from '@/lib/content';
import { pageMetadata } from '@/lib/metadata';

export const metadata = pageMetadata({
  title: "Training & Education",
  description: "Advancing maritime knowledge through specialized training, academic excellence, and industry-focused education programs at IIT Madras.",
  path: '/training',
});

export default async function Page() {
  return <Training facilities={await getTrainings()} />;
}
