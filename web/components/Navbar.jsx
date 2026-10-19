'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const NAV_LINKS = [
  { href: '/about', label: 'About' },
  { href: '/services', label: 'Services' },
  { href: '/research', label: 'Research' },
  { href: '/facilities', label: 'Facilities' },
  {
    label: 'Training & Programs', children: [
      { href: '/training', label: 'Training' },
      { href: '/programs', label: 'Programs' },
    ]
  },
  { href: '/media', label: 'News & Media' },
  { href: '/gallery', label: 'Gallery' },
  { href: '/careers', label: 'Careers' },
  { href: '/people', label: 'People' },
  { href: '/products', label: 'Products' },
];

export default function Navbar({ settings }) {
  const [open, setOpen] = useState(false);
  const [theme, setTheme] = useState('light');
  const pathname = usePathname();

  useEffect(() => {
    try {
      const saved = localStorage.getItem('ntcpwc-theme') || 'light';
      setTheme(saved);
      document.documentElement.setAttribute('data-theme', saved);
    } catch {}
  }, []);

  function toggleTheme() {
    const next = theme === 'light' ? 'dark' : 'light';
    setTheme(next);
    try {
      localStorage.setItem('ntcpwc-theme', next);
      document.cookie = `ntcpwc-theme=${next}; path=/; max-age=31536000`;
      document.documentElement.setAttribute('data-theme', next);
    } catch {}
  }

  return (
    <header className="navbar">
      <div className="navbar__container">
        <Link href="/" className="navbar__brand">
          <img src="/assets/logo.png" alt="NTCPWC" className="navbar__logo" onError={(e) => { e.target.style.display = 'none'; }} />
          <span className="navbar__name">NTCPWC</span>
        </Link>
        <nav className={`navbar__nav ${open ? 'navbar__nav--open' : ''}`}>
          {NAV_LINKS.map((link) =>
            link.children ? (
              <div key={link.label} className="navbar__dropdown">
                <span className="navbar__link navbar__link--parent">{link.label} ▾</span>
                <div className="navbar__dropdown-menu">
                  {link.children.map(c => (
                    <Link key={c.href} href={c.href} className={`navbar__dropdown-item ${pathname === c.href ? 'active' : ''}`} onClick={() => setOpen(false)}>{c.label}</Link>
                  ))}
                </div>
              </div>
            ) : (
              <Link key={link.href} href={link.href} className={`navbar__link ${pathname?.startsWith(link.href) ? 'active' : ''}`} onClick={() => setOpen(false)}>{link.label}</Link>
            )
          )}
        </nav>
        <div className="navbar__actions">
          <button className="navbar__theme-btn" onClick={toggleTheme} aria-label="Toggle theme">{theme === 'light' ? '🌙' : '☀️'}</button>
          <button className="navbar__menu-btn" onClick={() => setOpen(!open)} aria-label="Menu">☰</button>
        </div>
      </div>
    </header>
  );
}
