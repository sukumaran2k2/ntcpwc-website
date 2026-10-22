'use client';

import { useState } from 'react';
import SmartLink from '@/components/SmartLink';
import { openCookieSettings } from '@/lib/consent';

const svg = (path) => (
  <svg viewBox="0 0 24 24" fill="currentColor" width="15" height="15"><path d={path} /></svg>
);

const SOCIAL_ICONS = {
  linkedin: {
    label: 'LinkedIn',
    icon: svg('M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z'),
  },
  x: {
    label: 'X (Twitter)',
    icon: svg('M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.744l7.737-8.835L1.254 2.25H8.08l4.259 5.63 5.905-5.63zm-1.161 17.52h1.833L7.084 4.126H5.117z'),
  },
  youtube: {
    label: 'YouTube',
    icon: svg('M23.498 6.186a3.016 3.016 0 00-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 00.502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 002.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 002.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z'),
  },
  facebook: {
    label: 'Facebook',
    icon: svg('M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z'),
  },
  instagram: {
    label: 'Instagram',
    icon: svg('M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z'),
  },
};

export default function Footer({ settings }) {
  const [email, setEmail] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [status, setStatus] = useState('idle'); // idle | sending | done | error
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim() || status === 'sending') return;
    setStatus('sending');
    setError('');
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), company: honeypot, source: 'footer' }),
      });
      const body = await res.json().catch(() => ({}));
      if (res.ok) {
        setStatus('done');
      } else {
        setError(body.error || 'Something went wrong. Please try again.');
        setStatus('error');
      }
    } catch {
      setError('Could not reach the server. Please try again.');
      setStatus('error');
    }
  };

  const { footerDescription, location, govtLine, socials, footerGroups } = settings;

  return (
    <footer className="ftx">

      {/* ── CTA BAND ── */}
      <div className="ftx-cta-band">
        <div className="ftx-cta-inner">
          <div className="ftx-cta-text">
            <span className="ftx-eyebrow">A Centre of Excellence · IIT Madras</span>
            <h2 className="ftx-headline">
              Pioneering India's{' '}<br />blue economy.
            </h2>
          </div>

          <div className="ftx-subscribe">
            <p className="ftx-sub-label">Research &amp; programme updates</p>
            {status === 'done' ? (
              <div className="ftx-confirmed">
                <svg viewBox="0 0 20 20" fill="currentColor" width="14" height="14">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"/>
                </svg>
                Subscribed — thank you.
              </div>
            ) : (
              <>
                <form className="ftx-form" onSubmit={handleSubmit}>
                  <input
                    type="email"
                    className="ftx-input"
                    placeholder="Your email address"
                    aria-label="Your email address"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                  {/* hidden from people; bots tend to fill it, and then the signup is quietly dropped */}
                  <input
                    type="text"
                    name="company"
                    tabIndex={-1}
                    autoComplete="off"
                    aria-hidden="true"
                    value={honeypot}
                    onChange={(e) => setHoneypot(e.target.value)}
                    style={{ position: 'absolute', left: '-9999px', width: 1, height: 1, opacity: 0 }}
                  />
                  <button type="submit" className="ftx-sub-btn" disabled={status === 'sending'}>
                    {status === 'sending' ? 'Subscribing…' : 'Subscribe →'}
                  </button>
                </form>
                {status === 'error' && <p className="ftx-error" role="alert">{error}</p>}
              </>
            )}
          </div>
        </div>
      </div>

      {/* ── MAIN BODY ── */}
      <div className="ftx-main">
        <div className="ftx-main-inner">

          {/* BRAND COL */}
          <div className="ftx-brand">
            <SmartLink href="/" className="ftx-logo-link">
              <img src="/assets/logo-dark.png" alt="NTCPWC" className="ftx-logo" />
            </SmartLink>
            <p className="ftx-brand-desc">{footerDescription}</p>
            <div className="ftx-socials">
              {socials.filter((s) => SOCIAL_ICONS[s.platform]).map((s) => (
                <SmartLink key={s.platform + s.url} href={s.url} className="ftx-social" aria-label={SOCIAL_ICONS[s.platform].label}>
                  {SOCIAL_ICONS[s.platform].icon}
                </SmartLink>
              ))}
            </div>

            {/* LOCATION CHIP */}
            <div className="ftx-location">
              <svg viewBox="0 0 16 16" fill="currentColor" width="12" height="12">
                <path fillRule="evenodd" d="M8 0a5.5 5.5 0 00-5.5 5.5c0 3.694 4.614 8.72 5.14 9.289a.5.5 0 00.72 0C8.886 14.22 13.5 9.194 13.5 5.5A5.5 5.5 0 008 0zm0 8a2.5 2.5 0 110-5 2.5 2.5 0 010 5z" clipRule="evenodd"/>
              </svg>
              {location}
            </div>
          </div>

          {/* LINKS */}
          <nav className="ftx-nav">
            {footerGroups.map((group) => (
              <div key={group.title} className="ftx-nav-col">
                <h5 className="ftx-nav-heading">{group.title}</h5>
                <ul>
                  {group.links.map((item) => (
                    <li key={item.label + item.href}>
                      <SmartLink href={item.href} className="ftx-nav-link"
                        target={item.href?.startsWith('http') ? '_blank' : undefined}
                        rel={item.href?.startsWith('http') ? 'noopener noreferrer' : undefined}
                      >{item.label}</SmartLink>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>

        </div>
      </div>

      {/* ── BOTTOM BAR ── */}
      <div className="ftx-bottom">
        <div className="ftx-bottom-inner">
          <p className="ftx-copy">© {new Date().getFullYear()} NTCPWC · IIT Madras · All rights reserved.</p>
          <div className="ftx-legal">
            {[
              { label: 'Privacy Policy', href: '/privacy-policy' },
              { label: 'Terms of Use',   href: '/terms-of-use' },
              { label: 'Cookie settings', action: openCookieSettings },
              { label: 'Sitemap',        href: '#' },
            ].map((l, i) => (
              <span key={l.label} className="ftx-legal-item">
                {i > 0 && <span className="ftx-pipe">|</span>}
                {l.action ? (
                  <button type="button" className="ftx-legal-link" onClick={l.action}>{l.label}</button>
                ) : (
                  <SmartLink href={l.href} className="ftx-legal-link">{l.label}</SmartLink>
                )}
              </span>
            ))}
          </div>
          <p className="ftx-govt">{govtLine}</p>
        </div>
      </div>

    </footer>
  );
}
