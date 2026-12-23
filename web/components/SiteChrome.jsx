'use client';

import { useState, useEffect } from 'react';
import Preloader from './Preloader';
import AnnouncementBar from './AnnouncementBar';
import Navbar from './Navbar';
import Footer from './Footer';
import CookieBanner from './CookieBanner';
import NamiBot from './NamiBot';
import TextToSpeech from './TextToSpeech';

export default function SiteChrome({ menus, settings, children }) {
  const [preloaderDone, setPreloaderDone] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setPreloaderDone(true), 2200);
    return () => clearTimeout(t);
  }, []);

  return (
    <TextToSpeech>
      <Preloader />
      <Navbar {...menus} />
      {/* Header is position:fixed (so it never scrolls out of view, working around a
          known iOS Safari bug where overflow-x:hidden on body breaks sticky headers),
          so this wrapper reserves the header's height for whatever comes first below
          it — the announcement bar when present, or main directly when it isn't. */}
      <div className="site-body">
        <AnnouncementBar announcement={settings?.announcement} />
        <main>{children}</main>
      </div>
      <Footer settings={settings} />
      {preloaderDone && <CookieBanner />}
      {preloaderDone && <NamiBot />}
    </TextToSpeech>
  );
}
