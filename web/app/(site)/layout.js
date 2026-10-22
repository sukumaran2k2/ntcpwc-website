import SiteChrome from '@/components/SiteChrome';
import { getNavMenus, getSiteSettings } from '@/lib/content';

export default async function SiteLayout({ children }) {
  const [menus, settings] = await Promise.all([getNavMenus(), getSiteSettings()]);
  return (
    <SiteChrome menus={menus} settings={settings}>
      {children}
    </SiteChrome>
  );
}
