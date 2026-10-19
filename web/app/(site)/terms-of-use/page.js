import TermsOfUse from '@/views/TermsOfUse';
import { pageMetadata } from '@/lib/metadata';

export const metadata = pageMetadata({
  title: "Terms of Use",
  description: "The terms that govern use of the NTCPWC website.",
  path: '/terms-of-use',
});

export default function Page() {
  return <TermsOfUse />;
}
