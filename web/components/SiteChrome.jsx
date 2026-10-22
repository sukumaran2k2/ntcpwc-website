'use client';

import { useState, useEffect } from 'react';
import Preloader from './Preloader';
import AnnouncementBar from './AnnouncementBar';
import Navbar from './Navbar';
import Footer from './Footer';
import CookieBanner from './CookieBanner';
import NamiBot from './NamiBot';

export default function SiteChrome({ menus, settings, children }) {
  const [preloaderDone, setPreloaderDone] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setPreloaderDone(true), 2200);
    return () => clearTimeout(t);
  }, []);

  return (
    <>
      <Preloader />
      <AnnouncementBar announcement={settings?.announcement} />
      <Navbar {...menus} />
      <main>{children}</main>
      <Footer settings={settings} />
      {preloaderDone && <CookieBanner />}
      {preloaderDone && <NamiBot />}
    </>
  );
}
