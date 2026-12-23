import Script from 'next/script';
import './globals.css';
import { AppProvider } from '@/context/AppContext';
import Analytics from '@/components/Analytics';

const SITE_TITLE = 'NTCPWC - National Technology Centre for Ports, Waterways and Coasts';

export const metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'),
  title: { default: SITE_TITLE, template: '%s | NTCPWC' },
  description:
    'National Technology Centre for Ports, Waterways and Coasts (NTCPWC) at IIT Madras — indigenous maritime technology, research, consultancy and training for India\'s ports, waterways and coasts.',
  icons: { icon: { url: '/favicon.svg', type: 'image/svg+xml' } },
  openGraph: { siteName: 'NTCPWC', locale: 'en_IN', type: 'website' },
};

// viewportFit "cover" lets content paint under the iPhone notch/home-indicator area, so the
// safe-area-inset-* vars in App.css actually have a non-zero value to pad against.
export const viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#0d1117' },
  ],
};

// Applies saved theme/font size before first paint (AppContext takes over after hydration),
// but only when the consent cookie (or the legacy localStorage record) allows functional storage.
const prefsScript = `(function(){try{var m=document.cookie.match(/(?:^|; )ntcpwc_consent=([^;]*)/);var c=m?JSON.parse(decodeURIComponent(m[1])):JSON.parse(localStorage.getItem('ntcpwc-cookie-consent')||'null');if(!c||c.functional!==true)return;var d=document.documentElement;var t=localStorage.getItem('ntcpwc-theme');if(t)d.setAttribute('data-theme',t);var f=parseInt(localStorage.getItem('ntcpwc-fontsize')||'',10);if(f){d.style.setProperty('--fs-base',f+'px');d.style.fontSize=f+'px';}}catch(e){}})();`;

const translateInit = `function googleTranslateElementInit(){new google.translate.TranslateElement({pageLanguage:'en',includedLanguages:'hi,ta,te,kn,ml,mr,bn,gu,pa,or,ur,en',layout:google.translate.TranslateElement.InlineLayout.SIMPLE,autoDisplay:false},'google_translate_element');}`;

const translateStyle = `.goog-te-banner-frame.skiptranslate{display:none!important}.goog-te-menu-value:before{display:none}body{top:0!important}#google_translate_element{display:none!important}`;

export default function RootLayout({ children }) {
  return (
    <html lang="en" data-theme="light" suppressHydrationWarning>
      <head>
        <Script id="ntcpwc-prefs" strategy="beforeInteractive" dangerouslySetInnerHTML={{ __html: prefsScript }} />
        <link
          href="https://fonts.googleapis.com/css2?family=Nunito+Sans:opsz,wght@6..12,200;6..12,400;6..12,600;6..12,700;6..12,800;6..12,900&display=swap"
          rel="stylesheet"
        />
        <style dangerouslySetInnerHTML={{ __html: translateStyle }} />
      </head>
      <body>
        <div id="google_translate_element" />
        <div id="root">
          <AppProvider>
            {children}
            <Analytics />
          </AppProvider>
        </div>
        <Script id="google-translate-init" dangerouslySetInnerHTML={{ __html: translateInit }} />
        <Script src="https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit" />
      </body>
    </html>
  );
}
