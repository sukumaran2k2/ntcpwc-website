'use client';

import { useState } from 'react';
import SmartLink from '@/components/SmartLink';

export default function ServiceDetail({ service }) {
  const [lightbox, setLightbox] = useState(null);

  if (!service) {
    return (
      <div className="sd-404">
        <p>Service not found.</p>
        <SmartLink href="/services">← Back to Services</SmartLink>
      </div>
    );
  }

  return (
    <div className="sd-page">

      {/* HERO */}
      <section className="sd-hero">
        <div className="sd-hero__img-wrap">
          <img src={service.photos[0]?.src} alt={service.name} className="sd-hero__img" />
          <div className="sd-hero__scrim" />
        </div>
        <div className="sd-hero__content">
          <SmartLink href="/services" className="sd-back">
            <svg viewBox="0 0 20 20" fill="currentColor" width="14" height="14">
              <path fillRule="evenodd" d="M17 10a.75.75 0 01-.75.75H5.612l4.158 3.96a.75.75 0 11-1.04 1.08l-5.5-5.25a.75.75 0 010-1.08l5.5-5.25a.75.75 0 111.04 1.08L5.612 9.25H16.25A.75.75 0 0117 10z" clipRule="evenodd"/>
            </svg>
            All Services
          </SmartLink>
          <span className="sd-tag" style={{ color: service.accent }}>{service.tag}</span>
          <h1 className="sd-name">{service.name}</h1>
        </div>
      </section>

      {/* OVERVIEW */}
      <section className="sd-overview">
        <div className="sd-overview__inner">
          <div className="sd-overview__left">
            <p className="sd-eyebrow">Overview</p>
            <h2 className="sd-heading">About this research.</h2>
          </div>
          <div className="sd-overview__right">
            {service.overview.split('\n\n').map((p, i) => (
              <p key={i} className="sd-para">{p}</p>
            ))}
          </div>
        </div>
      </section>

      {/* SPECS */}
      <section className="sd-specs">
        <div className="sd-specs__inner">
          <p className="sd-eyebrow">Details</p>
          <div className="sd-specs-grid">
            {service.specs.map((s, i) => (
              <div key={i} className="sd-spec-row">
                <span className="sd-spec-label">{s.label}</span>
                <span className="sd-spec-value">{s.value}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* WHAT WE DO */}
      <section className="sd-items">
        <div className="sd-items__inner">
          <div className="sd-items__left">
            <p className="sd-eyebrow sd-eyebrow--light">What We Do</p>
            <h2 className="sd-heading sd-heading--light">Scope of work.</h2>
          </div>
          <ul className="sd-list">
            {service.items.map((item, i) => (
              <li key={i} className="sd-list__item">
                <span className="sd-list__n" style={{ color: service.accent }}>{String(i + 1).padStart(2, '0')}</span>
                <div>
                  <p className="sd-list__title">{item.title}</p>
                  <p className="sd-list__desc">{item.desc}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* GALLERY */}
      <section className="sd-gallery">
        <div className="sd-gallery__inner">
          <p className="sd-eyebrow">Gallery</p>
          <h2 className="sd-heading">Photos.</h2>
          <div className="sd-photo-grid">
            {service.photos.map((p, i) => (
              <div key={i} className="sd-photo" onClick={() => setLightbox(i)}>
                <img src={p.src} alt={p.caption} className="sd-photo__img" />
                <div className="sd-photo__overlay">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="20" height="20">
                    <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" strokeLinecap="round"/>
                  </svg>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* BACK */}
      <section className="sd-footer">
        <div className="sd-footer__inner">
          <SmartLink href="/research" className="sd-back-btn">
            <svg viewBox="0 0 20 20" fill="currentColor" width="14" height="14">
              <path fillRule="evenodd" d="M17 10a.75.75 0 01-.75.75H5.612l4.158 3.96a.75.75 0 11-1.04 1.08l-5.5-5.25a.75.75 0 010-1.08l5.5-5.25a.75.75 0 111.04 1.08L5.612 9.25H16.25A.75.75 0 0117 10z" clipRule="evenodd"/>
            </svg>
            Back to all research
          </SmartLink>
        </div>
      </section>

      {/* LIGHTBOX */}
      {lightbox !== null && (
        <div className="sd-lightbox" onClick={() => setLightbox(null)}>
          <div className="sd-lightbox__inner" onClick={e => e.stopPropagation()}>
            <button className="sd-lightbox__close" onClick={() => setLightbox(null)}>×</button>
            <img src={service.photos[lightbox].src} alt={service.photos[lightbox].caption} className="sd-lightbox__img" />
            <p className="sd-lightbox__cap">{service.photos[lightbox].caption}</p>
            <div className="sd-lightbox__nav">
              <button onClick={() => setLightbox((lightbox - 1 + service.photos.length) % service.photos.length)}>←</button>
              <span>{lightbox + 1} / {service.photos.length}</span>
              <button onClick={() => setLightbox((lightbox + 1) % service.photos.length)}>→</button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
