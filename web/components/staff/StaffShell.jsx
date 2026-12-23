'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import SmartLink from '@/components/SmartLink';
import { useApp } from '@/context/AppContext';
import { GROUPS, TYPES } from '@/lib/staff-cms';
import { StaffContext } from './StaffContext';

// The frame around every /staff page: session check, header, and the sidebar of content types.
export default function StaffShell({ children }) {
  const router = useRouter();
  const pathname = usePathname();
  const { theme, toggleTheme } = useApp();
  const [me, setMe] = useState(null); // null while checking, { error: true } if the server is unreachable
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/staff/me', { cache: 'no-store' })
      .then(async (res) => {
        if (cancelled) return;
        if (res.status === 401) return router.replace('/login');
        if (!res.ok) return setMe({ error: true });
        setMe(await res.json());
      })
      .catch(() => !cancelled && setMe({ error: true }));
    return () => {
      cancelled = true;
    };
  }, [router]);

  useEffect(() => setMenuOpen(false), [pathname]);

  // Lock body scroll while the off-canvas sidebar is open on mobile, same fixed-body
  // technique as the public navbar drawer (plain overflow:hidden doesn't reliably stop
  // touch-scroll on iOS Safari).
  useEffect(() => {
    if (!menuOpen) return;
    const scrollY = window.scrollY;
    const { style } = document.body;
    const prev = { position: style.position, top: style.top, left: style.left, right: style.right, width: style.width, overflow: style.overflow };
    style.position = 'fixed';
    style.top = `-${scrollY}px`;
    style.left = '0';
    style.right = '0';
    style.width = '100%';
    style.overflow = 'hidden';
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

  // Editors report unsaved changes here so leaving the page can ask first.
  const setDirty = useCallback((dirty) => {
    window.__staffDirty = dirty;
  }, []);
  useEffect(() => {
    const warn = (event) => {
      if (!window.__staffDirty) return;
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => {
      window.removeEventListener('beforeunload', warn);
      window.__staffDirty = false;
    };
  }, []);

  const go = useCallback(
    (href) => {
      if (window.__staffDirty && !window.confirm('You have unsaved changes. Leave without saving?')) return false;
      window.__staffDirty = false;
      router.push(href);
      return true;
    },
    [router]
  );

  const signOut = useCallback(async () => {
    if (window.__staffDirty && !window.confirm('You have unsaved changes. Sign out without saving?')) return;
    window.__staffDirty = false;
    await fetch('/api/staff/logout', { method: 'POST' }).catch(() => {});
    router.replace('/login');
  }, [router]);

  const value = useMemo(() => (me && !me.error ? { me, go, setDirty } : null), [me, go, setDirty]);

  if (!me) return <div className="staff"><p className="st-empty st-empty--page">Checking your session…</p></div>;
  if (me.error) {
    return (
      <div className="staff">
        <p className="st-empty st-empty--page">
          The dashboard could not reach the server.{' '}
          <button type="button" className="st-link" onClick={() => window.location.reload()}>Try again</button>
        </p>
      </div>
    );
  }

  const name = [me.user.firstname, me.user.lastname].filter(Boolean).join(' ') || me.user.email;
  const readable = (key) => me.can?.[TYPES[key].uid]?.read;
  const navClick = (href) => (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
    event.preventDefault();
    go(href);
  };

  return (
    <StaffContext.Provider value={value}>
      <div className="staff">
        <header className="staff-header">
          <div className="staff-header__inner">
            <button type="button" className="st-btn st-btn--ghost staff-menu-btn" onClick={() => setMenuOpen((o) => !o)} aria-expanded={menuOpen} aria-controls="staff-sidebar" aria-label="Toggle menu">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            </button>
            <SmartLink href="/" className="staff-brand" aria-label="NTCPWC home">
              <img src="/assets/logo-light.png" alt="NTCPWC" className="staff-logo logo-light" />
              <img src="/assets/logo-dark.png" alt="" className="staff-logo logo-dark" />
            </SmartLink>
            <span className="staff-title">Staff dashboard</span>
            <div className="staff-header__spacer" />
            <div className="staff-header__actions">
              <div className="staff-user">
                <span className="staff-user__name">{name}</span>
                {me.user.roles?.length ? <span className="staff-user__role">{me.user.roles.join(', ')}</span> : null}
              </div>
              <button type="button" className="st-btn st-btn--ghost" onClick={toggleTheme} aria-label="Switch between light and dark mode">
                {theme === 'light' ? 'Dark' : 'Light'}
              </button>
              <SmartLink href="/" className="st-btn st-btn--ghost">View website</SmartLink>
              <button type="button" className="st-btn" onClick={signOut}>Sign out</button>
            </div>
          </div>
        </header>

        <div className="staff-body">
          {menuOpen && <div className="staff-side-overlay" onClick={() => setMenuOpen(false)} aria-hidden="true" />}
          <nav id="staff-sidebar" className={`staff-side ${menuOpen ? 'is-open' : ''}`} aria-label="Staff sections">
            <a href="/staff" className={`staff-side__link ${pathname === '/staff' ? 'is-on' : ''}`} onClick={navClick('/staff')}>
              Dashboard
            </a>
            {GROUPS.map((group) => {
              const keys = group.keys.filter(readable);
              if (!keys.length) return null;
              return (
                <div key={group.title} className="staff-side__group">
                  <p className="staff-side__title">{group.title}</p>
                  {keys.map((key) => {
                    const href = `/staff/content/${key}`;
                    return (
                      <a key={key} href={href} className={`staff-side__link ${pathname === href || pathname.startsWith(`${href}/`) ? 'is-on' : ''}`} onClick={navClick(href)}>
                        {TYPES[key].label}
                      </a>
                    );
                  })}
                </div>
              );
            })}

            {/* Mobile-only: mirrors the header actions hidden off-canvas at this width */}
            <div className="staff-side__footer">
              <div className="staff-user staff-user--side">
                <span className="staff-user__name">{name}</span>
                {me.user.roles?.length ? <span className="staff-user__role">{me.user.roles.join(', ')}</span> : null}
              </div>
              <button type="button" className="st-btn st-btn--ghost" onClick={toggleTheme} aria-label="Switch between light and dark mode">
                {theme === 'light' ? 'Dark mode' : 'Light mode'}
              </button>
              <SmartLink href="/" className="st-btn st-btn--ghost">View website</SmartLink>
              <button type="button" className="st-btn" onClick={signOut}>Sign out</button>
            </div>
          </nav>
          <main className="staff-main">{children}</main>
        </div>
      </div>
    </StaffContext.Provider>
  );
}
