'use client';

import { useState, useEffect } from 'react';
import Preloader from './Preloader';
import Navbar from './Navbar';
import Footer from './Footer';
import CookieBanner from './CookieBanner';
import NamiBot from './NamiBot';

export default function SiteChrome({ menus, children }) {
  const [preloaderDone, setPreloaderDone] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setPreloaderDone(true), 2200);
    return () => clearTimeout(t);
  }, []);

  return (
    <>
      <Preloader />
      <Navbar {...menus} />
      <main>{children}</main>
      <Footer />
      {preloaderDone && <CookieBanner />}
      {preloaderDone && <NamiBot />}
    </>
  );
}
