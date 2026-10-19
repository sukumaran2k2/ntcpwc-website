import PrivacyPolicy from '@/views/PrivacyPolicy';
import { pageMetadata } from '@/lib/metadata';

export const metadata = pageMetadata({
  title: "Privacy Policy",
  description: "How NTCPWC collects, uses and protects information on this website.",
  path: '/privacy-policy',
});

export default function Page() {
  return <PrivacyPolicy />;
}
