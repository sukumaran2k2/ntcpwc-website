import Link from 'next/link';
export default function Footer({ settings }) {
  const year = new Date().getFullYear();
  return (
    <footer className="footer">
      <div className="footer__container">
        <div className="footer__brand">
          <img src="/assets/logo-dark.png" alt="NTCPWC" className="footer__logo" onError={() => {}} />
          <p className="footer__tagline">{settings?.tagline || 'National Technology Centre for Ports, Waterways and Coasts'}</p>
          <p className="footer__address">{settings?.address || 'IIT Madras, Chennai – 600036, Tamil Nadu, India'}</p>
        </div>
        <div className="footer__links">
          <h4>Services</h4>
          <Link href="/services">All Services</Link>
          <Link href="/research">Research</Link>
          <Link href="/facilities">Facilities</Link>
          <Link href="/products">Products</Link>
        </div>
        <div className="footer__links">
          <h4>Organisation</h4>
          <Link href="/about">About</Link>
          <Link href="/people">People</Link>
          <Link href="/careers">Careers</Link>
          <Link href="/training">Training</Link>
        </div>
        <div className="footer__links">
          <h4>Connect</h4>
          {settings?.email && <a href={`mailto:${settings.email}`}>{settings.email}</a>}
          {settings?.phone && <a href={`tel:${settings.phone}`}>{settings.phone}</a>}
          {settings?.linkedin && <a href={settings.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>}
          {settings?.twitter && <a href={settings.twitter} target="_blank" rel="noreferrer">Twitter/X</a>}
        </div>
      </div>
      <div className="footer__bottom">
        <p>© {year} NTCPWC, IIT Madras. All rights reserved.</p>
        <div className="footer__legal">
          <Link href="/privacy-policy">Privacy Policy</Link>
          <Link href="/terms-of-use">Terms of Use</Link>
        </div>
      </div>
    </footer>
  );
}
