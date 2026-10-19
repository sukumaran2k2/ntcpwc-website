import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import CookieBanner from '@/components/CookieBanner';
import { getSiteSettings } from '@/lib/cms';

export default async function SiteLayout({ children }) {
  const settings = await getSiteSettings().catch(() => null);
  return (
    <>
      <Navbar settings={settings} />
      <main>{children}</main>
      <Footer settings={settings} />
      <CookieBanner />
    </>
  );
}
