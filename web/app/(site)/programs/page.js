import Programs from '@/views/Programs';
import { getPrograms } from '@/lib/content';
import { pageMetadata } from '@/lib/metadata';

export const metadata = pageMetadata({
  title: "Programs",
  description: "Interdisciplinary programs that equip students and professionals with cutting-edge skills in maritime technology.",
  path: '/programs',
});

export default async function Page() {
  return <Programs facilities={await getPrograms()} />;
}
