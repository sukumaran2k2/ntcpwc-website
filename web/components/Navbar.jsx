'use client';

import { useState, useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { useApp } from "../context/AppContext";
import SmartLink from '@/components/SmartLink';
import { useConsent, hasConsent, deleteCookie } from '@/lib/consent';
import { useTTS } from '@/components/TextToSpeech';

// Logos live in /public/assets/ — referenced as static URLs
const logoLight = "/assets/logo-light.png";
const logoDark = "/assets/logo-dark.png";

// ─── DATA ────────────────────────────────────────────────────────────────────

const moreItems = [
  { label: "Training & Education", href: "/training" },
  { label: "People", href: "/people" },
  { label: "Media", href: "/media" },
];

// ─── HELPERS ─────────────────────────────────────────────────────────────────

function Chevron() {
  return <div className="chevron" />;
}

function FullscreenIcon({ exit }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      width="15"
      height="15"
      aria-hidden="true"
    >
      <path
        d={
          exit
            ? "M8 3v3a2 2 0 01-2 2H3m18 0h-3a2 2 0 01-2-2V3m0 18v-3a2 2 0 012-2h3M3 16h3a2 2 0 012 2v3"
            : "M8 3H5a2 2 0 00-2 2v3m18 0V5a2 2 0 00-2-2h-3m0 18h3a2 2 0 002-2v-3M3 16v3a2 2 0 002 2h3"
        }
      />
    </svg>
  );
}

// ─── MOBILE ACCORDION ────────────────────────────────────────────────────────

function MobAccordion({ label, children, singleCol = false }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="mob-accordion">
      <div
        className={`mob-trigger${open ? " active" : ""}`}
        onClick={() => setOpen((o) => !o)}
      >
        {label} <i />
      </div>
      <div
        className={`mob-content${open ? " open" : ""}${singleCol ? " single-col" : ""}`}
      >
        {children}
      </div>
    </div>
  );
}

// ─── MAIN COMPONENT ──────────────────────────────────────────────────────────

export default function Navbar({ facilitiesItems, productsItems }) {
  const { theme, toggleTheme, changeFontSize } = useApp();
  const [menuOpen, setMenuOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const [mobFontOpen, setMobFontOpen] = useState(false);
  const navRef = useRef(null);
  const langRef = useRef(null);
  const path = usePathname();
  const isActive = (href) =>
    href !== "#" && (path === href || path.startsWith(href + "/"));

  // Lock body scroll when mobile menu open.
  // Plain `overflow: hidden` on body doesn't reliably stop touch-scroll on
  // iOS Safari (it keeps rubber-banding the page behind a fixed overlay), so
  // pin body in place with position:fixed and restore the scroll position on close.
  useEffect(() => {
    if (!menuOpen) return;
    const scrollY = window.scrollY;
    const { style } = document.body;
    const prev = {
      position: style.position,
      top: style.top,
      left: style.left,
      right: style.right,
      width: style.width,
      overflow: style.overflow,
    };
    style.position = "fixed";
    style.top = `-${scrollY}px`;
    style.left = "0";
    style.right = "0";
    style.width = "100%";
    style.overflow = "hidden";
    return () => {
      style.position = prev.position;
      style.top = prev.top;
      style.left = prev.left;
      style.right = prev.right;
      style.width = prev.width;
      style.overflow = prev.overflow;
      window.scrollTo(0, scrollY);
    };
  }, [menuOpen]);

  // Close lang dropdown on outside click
  useEffect(() => {
    const handler = (e) => {
      if (langRef.current && !langRef.current.contains(e.target))
        setLangOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const openMenu = () => setMenuOpen(true);
  const closeMenu = () => { setMenuOpen(false); setMobFontOpen(false); };
  const toggleMenu = () => setMenuOpen((o) => !o);

  const languages = [
    { code: "en", label: "English" },
    { code: "hi", label: "हिन्दी" },
    { code: "ta", label: "தமிழ்" },
    { code: "te", label: "తెలుగు" },
    { code: "kn", label: "ಕನ್ನಡ" },
    { code: "ml", label: "മലയാളം" },
    { code: "mr", label: "मराठी" },
    { code: "bn", label: "বাংলা" },
    { code: "gu", label: "ગુજરાતી" },
    { code: "pa", label: "ਪੰਜਾਬੀ" },
    { code: "or", label: "ଓଡ଼ିଆ" },
    { code: "ur", label: "اردو" },
  ];

  const [activeLang, setActiveLang] = useState("en");
  const [langReady, setLangReady] = useState(false);
  const { functional } = useConsent();

  // Trigger Google Translate instantly via the hidden select element
  const applyGoogleTranslate = (code) => {
    // Try the combo select first (fastest)
    const sel = document.querySelector(".goog-te-combo");
    if (sel) {
      sel.value = code === "en" ? "" : code;
      sel.dispatchEvent(new Event("change"));
      return;
    }
    if (!hasConsent("functional")) {
      // No consent to store the language: wait for the translate widget instead of using a cookie + reload.
      let tries = 0;
      const wait = () => {
        const s = document.querySelector(".goog-te-combo");
        if (s) { s.value = code === "en" ? "" : code; s.dispatchEvent(new Event("change")); }
        else if (++tries < 30) setTimeout(wait, 400);
      };
      wait();
      return;
    }
    // Fallback: set cookie and reload once
    const exp = new Date(Date.now() + 365 * 864e5).toUTCString();
    document.cookie = `googtrans=/en/${code};expires=${exp};path=/`;
    document.cookie = `googtrans=/en/${code};expires=${exp};domain=${location.hostname};path=/`;
    window.location.reload();
  };

  const switchLang = (code) => {
    setActiveLang(code);
    if (hasConsent("functional")) localStorage.setItem("ntcpwc-lang", code);
    setLangOpen(false);
    if (code === "en") {
      // Restore to English
      const frame = document.querySelector(".goog-te-banner-frame");
      const restore = frame?.contentDocument?.querySelector(
        "#restoreButton, .restore",
      );
      if (restore) {
        restore.click();
        return;
      }
      const sel = document.querySelector(".goog-te-combo");
      if (sel) {
        sel.value = "";
        sel.dispatchEvent(new Event("change"));
        return;
      }
    }
    applyGoogleTranslate(code);
  };

  // On mount: reapply saved language if not English
  useEffect(() => {
    const allowed = hasConsent("functional");
    // Google's own widget also stores the chosen language in a "googtrans" cookie; without consent it must not outlive the visit.
    if (!allowed) deleteCookie("googtrans");
    const saved = allowed ? localStorage.getItem("ntcpwc-lang") : null;
    if (saved) setActiveLang(saved);
    setLangReady(true);
    if (saved && saved !== "en") {
      // Wait for Google Translate to initialise
      const attempt = () => {
        const sel = document.querySelector(".goog-te-combo");
        if (sel) {
          sel.value = saved;
          sel.dispatchEvent(new Event("change"));
        } else setTimeout(attempt, 500);
      };
      setTimeout(attempt, 800);
    }
  }, []);

  // Consent granted after the language was picked: remember it from now on.
  useEffect(() => {
    if (langReady && functional) localStorage.setItem("ntcpwc-lang", activeLang);
  }, [langReady, functional, activeLang]);

  // Without functional consent, drop the widget's googtrans cookie when the page is left.
  useEffect(() => {
    if (functional) return;
    const clear = () => deleteCookie("googtrans");
    window.addEventListener("pagehide", clear);
    return () => window.removeEventListener("pagehide", clear);
  }, [functional]);

  const currentLang = languages.find((l) => l.code === activeLang);
  const tts = useTTS();

  // Full screen via the Fullscreen API (Safari/iPad still need the webkit-prefixed version).
  // The button only renders where it works — e.g. not on iPhone.
  const [canFullscreen, setCanFullscreen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  useEffect(() => {
    setCanFullscreen(Boolean(document.fullscreenEnabled || document.webkitFullscreenEnabled));
    // also fires when the visitor leaves full screen with Esc
    const sync = () =>
      setIsFullscreen(Boolean(document.fullscreenElement || document.webkitFullscreenElement));
    document.addEventListener("fullscreenchange", sync);
    document.addEventListener("webkitfullscreenchange", sync);
    return () => {
      document.removeEventListener("fullscreenchange", sync);
      document.removeEventListener("webkitfullscreenchange", sync);
    };
  }, []);

  const toggleFullscreen = () => {
    const el = document.documentElement;
    const result =
      document.fullscreenElement || document.webkitFullscreenElement
        ? (document.exitFullscreen || document.webkitExitFullscreen).call(document)
        : (el.requestFullscreen || el.webkitRequestFullscreen).call(el);
    Promise.resolve(result).catch(() => {}); // the browser may refuse; nothing to do
  };
  const fullscreenLabel = isFullscreen ? "Exit full screen" : "Full screen";

  return (
    <>
      {/* ── OVERLAY ── */}
      <div
        id="menu-overlay"
        className={menuOpen ? "open" : ""}
        onClick={closeMenu}
      />

      {/* ── HEADER ── */}
      <header ref={navRef}>
        <div className="nav-inner">
          {/* LOGO */}
          <SmartLink href="/" className="logo-box" onClick={closeMenu}>
            <img
              src={logoLight}
              className="nav-logo-img logo-light"
              alt="NTCPWC Logo"
            />
            <img
              src={logoDark}
              className="nav-logo-img logo-dark"
              alt="NTCPWC Logo"
            />
          </SmartLink>

          {/* DESKTOP NAV */}
          <div className="right-group">
            <ul className="nav-main">
              <li>
                <SmartLink
                  href="/"
                  className={isActive("/") && path === "/" ? "accent-link" : ""}
                >
                  Home
                </SmartLink>
              </li>
              <li>
                <SmartLink
                  href="/about"
                  className={isActive("/about") ? "accent-link" : ""}
                >
                  About
                </SmartLink>
              </li>

              {/* Facilities mega */}
              <li>
                <SmartLink
                  href="/facilities"
                  className={isActive("/facilities") ? "accent-link" : ""}
                >
                  Facilities <Chevron />
                </SmartLink>
                <div className="mega-menu mega-facility">
                  {facilitiesItems.map((item) => (
                    <SmartLink
                      key={item.title}
                      href={item.href}
                      className="menu-item"
                    >
                      <img
                        src={item.img}
                        className="item-img"
                        alt={item.title}
                      />
                      <div className="item-text">
                        <h4>{item.title}</h4>
                        {item.sub && <p>{item.sub}</p>}
                      </div>
                    </SmartLink>
                  ))}
                </div>
              </li>

              <li>
                <SmartLink
                  href="/services"
                  className={isActive("/services") ? "accent-link" : ""}
                >
                  Services
                </SmartLink>
              </li>
              <li>
                <SmartLink
                  href="/research"
                  className={isActive("/research") ? "accent-link" : ""}
                >
                  Research
                </SmartLink>
              </li>

              {/* Products mega */}
              <li>
                <SmartLink
                  href="/products"
                  className={isActive("/products") ? "accent-link" : ""}
                >
                  Products <Chevron />
                </SmartLink>
                <div className="mega-menu mega-products">
                  {productsItems.map((item) => (
                    <SmartLink key={item.title} href={item.href} className="menu-item">
                      <img
                        src={item.img}
                        className="item-img"
                        alt={item.title}
                      />
                      <div className="item-text">
                        <h4>{item.title}</h4>
                      </div>
                    </SmartLink>
                  ))}
                </div>
              </li>

              <li>
                <SmartLink
                  href="/gallery"
                  className={isActive("/gallery") ? "accent-link" : ""}
                >
                  Gallery
                </SmartLink>
              </li>
              <li>
                <SmartLink
                  href="/programs"
                  className={isActive("/programs") ? "accent-link" : ""}
                >
                  Programs
                </SmartLink>
              </li>
              <li>
                <SmartLink
                  href="/careers"
                  className={isActive("/careers") ? "accent-link" : ""}
                >
                  Careers
                </SmartLink>
              </li>

              {/* More dropdown */}
              <li>
                <SmartLink
                  href="#"
                  className={
                    [
                      "/media",
                      "/training",
                      "/people",
                    ].some((p) => path.startsWith(p))
                      ? "accent-link"
                      : ""
                  }
                >
                  More <Chevron />
                </SmartLink>
                <div className="standard-dropdown">
                  {moreItems.map((item) => (
                    <SmartLink key={item.label} href={item.href}>
                      {item.label}
                    </SmartLink>
                  ))}
                  <SmartLink href="/login" className="staff-login-btn">
                    Staff Login
                  </SmartLink>
                </div>
              </li>
            </ul>

            {/* DESKTOP ACCESSIBILITY UTILS */}
            <div className="nav-utils">
              {/* TEXT SIZE — one button; A- / A / A+ appear on hover or keyboard focus */}
              <div className="font-wrap">
                <button className="util-btn font-btn" title="Text size" aria-label="Text size">
                  Aa
                </button>
                <div className="font-menu">
                  <div className="font-menu__panel">
                    <button
                      className="util-btn"
                      onClick={() => changeFontSize(-2)}
                      title="Decrease font size"
                    >
                      A-
                    </button>
                    <button
                      className="util-btn"
                      onClick={() => changeFontSize("reset")}
                      title="Reset font size"
                    >
                      A
                    </button>
                    <button
                      className="util-btn"
                      onClick={() => changeFontSize(2)}
                      title="Increase font size"
                    >
                      A+
                    </button>
                  </div>
                </div>
              </div>
              <button
                className="util-btn theme-btn"
                onClick={toggleTheme}
                title={
                  theme === "light"
                    ? "Switch to dark mode"
                    : "Switch to light mode"
                }
              >
                {theme === "light" ? (
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    width="15"
                    height="15"
                  >
                    <path
                      d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                ) : (
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    width="15"
                    height="15"
                  >
                    <circle cx="12" cy="12" r="5" />
                    <path
                      d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"
                      strokeLinecap="round"
                    />
                  </svg>
                )}
              </button>

              {/* FULL SCREEN */}
              {canFullscreen && (
                <button
                  className="util-btn fullscreen-btn"
                  onClick={toggleFullscreen}
                  title={fullscreenLabel}
                  aria-label={fullscreenLabel}
                >
                  <FullscreenIcon exit={isFullscreen} />
                </button>
              )}

              {/* TEXT TO SPEECH */}
              {tts?.supported && (
                <button
                  className={`util-btn tts-nav-btn ${tts.playing ? 'tts-nav-btn--active' : ''}`}
                  onClick={tts.playing || tts.paused ? tts.stop : tts.toggle}
                  title={tts.playing || tts.paused ? 'Stop speech' : 'Read page aloud'}
                  aria-label={tts.playing || tts.paused ? 'Stop speech' : 'Read page aloud'}
                >
                  {tts.playing && !tts.paused ? (
                    <svg viewBox="0 0 24 24" fill="currentColor" width="15" height="15">
                      <rect x="6" y="6" width="12" height="12" rx="2"/>
                    </svg>
                  ) : (
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="15" height="15">
                      <path d="M11 5L6 9H2v6h4l5 4V5z" strokeLinecap="round" strokeLinejoin="round"/>
                      <path d="M15.54 8.46a5 5 0 010 7.07" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  )}
                </button>
              )}

              {/* LANGUAGE SWITCHER */}
              <div className="lang-wrap" ref={langRef}>
                <button
                  className="util-btn lang-btn"
                  onClick={() => setLangOpen((o) => !o)}
                  title="Change language"
                >
                  <svg
                    viewBox="0 0 20 20"
                    fill="currentColor"
                    width="12"
                    height="12"
                  >
                    <path d="M10 2a8 8 0 100 16A8 8 0 0010 2zm0 1.5c.98 0 2.05.87 2.84 2.5H7.16C7.95 4.37 9.02 3.5 10 3.5zm-3.2 4h6.4c.16.63.25 1.3.25 2s-.09 1.37-.25 2H6.8A10.6 10.6 0 016.55 9.5c0-.7.09-1.37.25-2zm-3.54 0h1.9a12 12 0 000 4h-1.9A6.53 6.53 0 013 9.5c0-.7.09-1.37.26-2zm10.58 0h1.9c.17.63.26 1.3.26 2s-.09 1.37-.26 2h-1.9a12 12 0 000-4zM7.16 13h5.68C12.05 14.63 11 15.5 10 15.5c-.98 0-2.05-.87-2.84-2.5z" />
                  </svg>
                  <span className="lang-btn__label">{currentLang?.label}</span>
                </button>
                {langOpen && (
                  <div className="lang-dropdown">
                    {languages.map((l) => (
                      <button
                        key={l.code}
                        className={`lang-option ${activeLang === l.code ? "lang-option--active" : ""}`}
                        onClick={() => switchLang(l.code)}
                      >
                        {l.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* HAMBURGER */}
          <div
            className={`hamburger${menuOpen ? " open" : ""}`}
            id="ham-trigger"
            onClick={toggleMenu}
            aria-label="Toggle menu"
            role="button"
          >
            <span />
            <span />
            <span />
          </div>
        </div>
      </header>

      {/* ── MOBILE DRAWER ── */}
      <nav
        id="mobile-nav"
        className={menuOpen ? "open" : ""}
        aria-hidden={!menuOpen}
      >
        <div className="mob-menu-container">
          <div className="mob-top-row">
            <div
              className="mob-acc-grid mob-acc-grid--top"
              style={{ gridTemplateColumns: `repeat(${2 + (tts?.supported ? 1 : 0) + (canFullscreen ? 1 : 0)}, 1fr)` }}
            >
            <button
              className="mob-btn"
              aria-expanded={mobFontOpen}
              aria-controls="mob-font-options"
              onClick={() => setMobFontOpen((o) => !o)}
            >
              A <i className={`mob-font-chevron ${mobFontOpen ? "open" : ""}`} />
            </button>
            <button
              className="mob-btn"
              onClick={() => {
                toggleTheme();
                closeMenu();
              }}
            >
              {theme === "light" ? "🌙 Dark" : "☀️ Light"}
            </button>
            {tts?.supported && (
              <button
                className="mob-btn mob-tts-btn"
                aria-label={tts.playing && !tts.paused ? "Stop Speech" : "Read Aloud"}
                onClick={() => {
                  // Unlike the desktop nav icon (which opens the settings panel), this
                  // quick-action button is meant to read the page immediately on tap —
                  // its own icon already swaps to "Stop" once playing, so it must
                  // actually start speech here rather than just open the panel.
                  if (tts.playing || tts.paused) { tts.stop(); }
                  else { tts.readPage(); }
                  closeMenu();
                }}
              >
                {tts.playing && !tts.paused ? (
                  <>
                    <svg viewBox="0 0 24 24" fill="currentColor" width="14" height="14">
                      <rect x="6" y="6" width="12" height="12" rx="2"/>
                    </svg>
                    Stop
                  </>
                ) : (
                  <>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="14" height="14">
                      <path d="M11 5L6 9H2v6h4l5 4V5z" strokeLinecap="round" strokeLinejoin="round"/>
                      <path d="M15.54 8.46a5 5 0 010 7.07" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                    Read
                  </>
                )}
              </button>
            )}
            {canFullscreen && (
              <button
                className="mob-btn mob-fullscreen-btn"
                aria-label={fullscreenLabel}
                onClick={() => {
                  toggleFullscreen();
                  closeMenu();
                }}
              >
                <FullscreenIcon exit={isFullscreen} />
                Full
              </button>
            )}
            </div>
            <button
              type="button"
              className="mob-close-btn"
              aria-label="Close menu"
              onClick={closeMenu}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
                <line x1="4" y1="4" x2="20" y2="20" />
                <line x1="20" y1="4" x2="4" y2="20" />
              </svg>
            </button>
          </div>
          <div id="mob-font-options" className={`mob-font-options ${mobFontOpen ? "open" : ""}`}>
            <button className="mob-btn" onClick={() => changeFontSize(-2)}>
              A-
            </button>
            <button className="mob-btn" onClick={() => changeFontSize("reset")}>
              A
            </button>
            <button className="mob-btn" onClick={() => changeFontSize(2)}>
              A+
            </button>
          </div>
          <SmartLink href="/" className="mob-link home-link" onClick={closeMenu}>
            Home
          </SmartLink>
          <SmartLink href="/about" className="mob-link" onClick={closeMenu}>
            About Us
          </SmartLink>

          <MobAccordion label="Facilities">
            {facilitiesItems.map((item) => (
              <SmartLink
                key={item.title}
                href={item.href}
                className="mob-sub-item"
                onClick={closeMenu}
              >
                {item.title}
              </SmartLink>
            ))}
          </MobAccordion>

          <SmartLink href="/services" className="mob-link" onClick={closeMenu}>
            Services
          </SmartLink>
          <SmartLink href="/research" className="mob-link" onClick={closeMenu}>
            Research
          </SmartLink>

          <MobAccordion label="Products">
            {productsItems.map((item) => (
              <SmartLink
                key={item.title}
                href={item.href}
                className="mob-sub-item"
                onClick={closeMenu}
              >
                {item.title}
              </SmartLink>
            ))}
          </MobAccordion>

          <SmartLink href="/gallery" className="mob-link" onClick={closeMenu}>
            Gallery
          </SmartLink>
          <SmartLink href="/programs" className="mob-link" onClick={closeMenu}>
            Programs
          </SmartLink>
          <SmartLink href="/careers" className="mob-link" onClick={closeMenu}>
            Careers
          </SmartLink>

          <MobAccordion label="More Resources" singleCol>
            {moreItems.map((item) => (
              <SmartLink
                key={item.label}
                href={item.href}
                className="mob-sub-item"
                onClick={closeMenu}
              >
                {item.label}
              </SmartLink>
            ))}
          </MobAccordion>
        </div>

        {/* MOBILE FOOTER (LOGIN) */}
        <div className="mob-footer">
          <SmartLink href="/login" className="mob-btn staff-login-mobile" onClick={closeMenu}>
            Staff Login
          </SmartLink>
        </div>
      </nav>
    </>
  );
}
