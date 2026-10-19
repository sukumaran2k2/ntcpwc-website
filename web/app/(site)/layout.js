import SiteChrome from '@/components/SiteChrome';
import { getNavMenus } from '@/lib/content';

export default async function SiteLayout({ children }) {
  return <SiteChrome menus={await getNavMenus()}>{children}</SiteChrome>;
}
