'use client';
import { useState, useEffect } from 'react';
export default function CookieBanner() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    try { if (!localStorage.getItem('ntcpwc-cookie-consent')) setShow(true); } catch {}
  }, []);
  if (!show) return null;
  function accept() {
    try { localStorage.setItem('ntcpwc-cookie-consent', 'accepted'); } catch {}
    setShow(false);
  }
  return (
    <div className="cookie-banner" role="dialog" aria-label="Cookie consent">
      <p className="cookie-banner__text">We use essential cookies to ensure the site works correctly. By continuing, you agree to our <a href="/privacy-policy">Privacy Policy</a>.</p>
      <div className="cookie-banner__actions">
        <button onClick={accept} className="btn btn--primary btn--sm">Accept</button>
        <button onClick={() => setShow(false)} className="btn btn--outline btn--sm">Dismiss</button>
      </div>
    </div>
  );
}
