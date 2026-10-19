import './globals.css';

export const metadata = {
  title: {
    default: 'NTCPWC — National Technology Centre for Ports, Waterways and Coasts',
    template: '%s | NTCPWC',
  },
  description: 'NTCPWC is a premier technical institution at IIT Madras dedicated to research, consultancy and training for ports, waterways and coastal infrastructure.',
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'),
  openGraph: { siteName: 'NTCPWC', locale: 'en_IN', type: 'website' },
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Inline theme script prevents flash-of-wrong-theme on first paint */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=document.cookie.match(/ntcpwc-theme=([^;]+)/)?.[1]||localStorage.getItem('ntcpwc-theme')||'light';document.documentElement.setAttribute('data-theme',t);}catch(e){}})();`,
          }}
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
