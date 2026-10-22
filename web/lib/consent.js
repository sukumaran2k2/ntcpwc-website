// Cookie consent: single source of truth, stored in a first-party cookie so it survives every reload and page.
import { useSyncExternalStore } from 'react';

export const CONSENT_COOKIE = 'ntcpwc_consent';
const LEGACY_KEY = 'ntcpwc-cookie-consent';
const CONSENT_EVENT = 'ntcpwc:consent';
const OPEN_EVENT = 'ntcpwc:open-cookie-settings';
const YEAR = 365 * 24 * 60 * 60;

const NONE = Object.freeze({ decided: false, necessary: true, analytics: false, functional: false });

/* ── cookie helpers ───────────────────────────────────────────────────────── */

export function getCookie(name) {
  if (typeof document === 'undefined') return null;
  const hit = document.cookie.split('; ').find((c) => c.startsWith(`${name}=`));
  return hit ? hit.slice(name.length + 1) : null;
}

export function setCookie(name, value, maxAge) {
  const parts = [`${name}=${value}`, 'Path=/', 'SameSite=Lax'];
  if (maxAge) parts.push(`Max-Age=${maxAge}`);
  if (location.protocol === 'https:') parts.push('Secure');
  document.cookie = parts.join('; ');
}

export function deleteCookie(name) {
  const host = location.hostname;
  for (const domain of ['', `; Domain=${host}`, `; Domain=.${host}`]) {
    document.cookie = `${name}=; Max-Age=0; Path=/${domain}`;
  }
}

/* ── consent state ────────────────────────────────────────────────────────── */

let cachedRaw;
let cachedValue = NONE;

function parse(raw) {
  try {
    const c = JSON.parse(decodeURIComponent(raw));
    if (c?.v !== 1) return NONE;
    return Object.freeze({ decided: true, necessary: true, analytics: c.analytics === true, functional: c.functional === true });
  } catch {
    return NONE;
  }
}

// Earlier versions kept the choice in localStorage; carry it over once.
function migrateLegacy() {
  try {
    const legacy = localStorage.getItem(LEGACY_KEY);
    if (!legacy) return;
    localStorage.removeItem(LEGACY_KEY);
    const old = JSON.parse(legacy);
    writeConsent({ analytics: old.analytics === true, functional: old.functional === true });
  } catch {}
}

function writeConsent({ analytics, functional }) {
  const payload = { v: 1, necessary: true, analytics: !!analytics, functional: !!functional, date: new Date().toISOString() };
  setCookie(CONSENT_COOKIE, encodeURIComponent(JSON.stringify(payload)), YEAR);
}

export function getConsent() {
  if (typeof document === 'undefined') return NONE;
  let raw = getCookie(CONSENT_COOKIE);
  if (raw === null) {
    migrateLegacy();
    raw = getCookie(CONSENT_COOKIE);
  }
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedValue = raw === null ? NONE : parse(raw);
  }
  return cachedValue;
}

export const hasConsent = (category) => getConsent()[category] === true;

function clearFunctional() {
  for (const key of ['ntcpwc-theme', 'ntcpwc-fontsize', 'ntcpwc-lang']) {
    try { localStorage.removeItem(key); } catch {}
  }
  deleteCookie('googtrans');
}

function clearAnalytics() {
  deleteCookie('ntcpwc_vid');
  deleteCookie('ntcpwc_sid');
}

export function saveConsent(prefs) {
  const before = getConsent();
  const next = { analytics: !!prefs.analytics, functional: !!prefs.functional };
  writeConsent(next);
  if (before.functional && !next.functional) clearFunctional();
  if (before.analytics && !next.analytics) clearAnalytics();
  window.dispatchEvent(new Event(CONSENT_EVENT));
}

function subscribe(onChange) {
  window.addEventListener(CONSENT_EVENT, onChange);
  return () => window.removeEventListener(CONSENT_EVENT, onChange);
}

export const useConsent = () => useSyncExternalStore(subscribe, getConsent, () => NONE);

/* ── re-opening the banner (footer "Cookie settings") ─────────────────────── */

let openRequested = false;

export function openCookieSettings() {
  openRequested = true;
  window.dispatchEvent(new Event(OPEN_EVENT));
}

// The banner mounts after the preloader, so a request made earlier is picked up on mount.
export function consumeOpenRequest() {
  const was = openRequested;
  openRequested = false;
  return was;
}

export const OPEN_COOKIE_SETTINGS_EVENT = OPEN_EVENT;
