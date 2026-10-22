'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { useConsent, getCookie, setCookie } from '@/lib/consent';

const YEAR = 365 * 24 * 60 * 60;
const SESSION_IDLE_MS = 30 * 60 * 1000;
const SKIPPED = ['/login', '/500', '/staff'];

const newId = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`);

function visitorId() {
  let id = getCookie('ntcpwc_vid');
  if (!id) id = newId();
  setCookie('ntcpwc_vid', id, YEAR);
  return id;
}

// Session cookie "id.lastActivity": a new session starts after 30 minutes without a page view.
function sessionId() {
  const now = Date.now();
  const [id, last] = (getCookie('ntcpwc_sid') || '').split('.');
  const fresh = !id || !last || now - Number(last) > SESSION_IDLE_MS;
  const sid = fresh ? newId() : id;
  setCookie('ntcpwc_sid', `${sid}.${now}`);
  return sid;
}

// Do Not Track and Global Privacy Control are honoured even when analytics cookies were accepted.
const optedOutByBrowser = () => navigator.doNotTrack === '1' || window.doNotTrack === '1' || navigator.globalPrivacyControl === true;

export default function Analytics() {
  const pathname = usePathname();
  const { analytics } = useConsent();
  const sentPath = useRef(null);
  const firstView = useRef(true);

  useEffect(() => {
    if (!analytics || !pathname || SKIPPED.includes(pathname) || optedOutByBrowser()) return;
    if (sentPath.current === pathname) return;

    // Wait a moment so document.title already reflects the new page after client-side navigation.
    const timer = setTimeout(() => {
      sentPath.current = pathname;
      let referrer = '';
      if (firstView.current && document.referrer) {
        try { if (new URL(document.referrer).origin !== location.origin) referrer = document.referrer; } catch {}
      }
      firstView.current = false;
      try {
        fetch('/api/analytics/collect', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          keepalive: true,
          body: JSON.stringify({
            path: pathname,
            title: document.title,
            referrer,
            visitorId: visitorId(),
            sessionId: sessionId(),
            language: navigator.language,
            screenWidth: window.screen?.width || window.innerWidth,
          }),
        }).catch(() => {});
      } catch {}
    }, 150);
    return () => clearTimeout(timer);
  }, [pathname, analytics]);

  return null;
}
