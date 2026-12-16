'use client';

import { useState } from "react";
import SmartLink from '@/components/SmartLink';

/* ── Shared pieces ────────────────────────────────────────────────────── */

function BackLink() {
  return (
    <SmartLink href="/facilities" className="fac-detail__back">
      <svg viewBox="0 0 20 20" fill="currentColor" width="14" height="14">
        <path fillRule="evenodd" d="M17 10a.75.75 0 01-.75.75H5.612l4.158 3.96a.75.75 0 11-1.04 1.08l-5.5-5.25a.75.75 0 010-1.08l5.5-5.25a.75.75 0 111.04 1.08L5.612 9.25H16.25A.75.75 0 0117 10z" clipRule="evenodd" />
      </svg>
      All Facilities
    </SmartLink>
  );
}

function BackButton() {
  return (
    <section className="fac-detail__footer">
      <div className="fac-detail__footer-inner">
        <SmartLink href="/facilities" className="fac-back-btn">
          <svg viewBox="0 0 20 20" fill="currentColor" width="14" height="14">
            <path fillRule="evenodd" d="M17 10a.75.75 0 01-.75.75H5.612l4.158 3.96a.75.75 0 11-1.04 1.08l-5.5-5.25a.75.75 0 010-1.08l5.5-5.25a.75.75 0 111.04 1.08L5.612 9.25H16.25A.75.75 0 0117 10z" clipRule="evenodd" />
          </svg>
          Back to all facilities
        </SmartLink>
      </div>
    </section>
  );
}

function Lightbox({ photos, lightbox, setLightbox }) {
  if (lightbox === null) return null;
  return (
    <div className="fac-lightbox" onClick={() => setLightbox(null)}>
      <div className="fac-lightbox__inner" onClick={(e) => e.stopPropagation()}>
        <button className="fac-lightbox__close" onClick={() => setLightbox(null)}>×</button>
        <img src={photos[lightbox].src} alt={photos[lightbox].caption} className="fac-lightbox__img" />
        <p className="fac-lightbox__cap">{photos[lightbox].caption}</p>
        <div className="fac-lightbox__nav">
          <button onClick={() => setLightbox((lightbox - 1 + photos.length) % photos.length)}>←</button>
          <span>{lightbox + 1} / {photos.length}</span>
          <button onClick={() => setLightbox((lightbox + 1) % photos.length)}>→</button>
        </div>
      </div>
    </div>
  );
}

function PhotoGrid({ photos, onSelect }) {
  if (!photos.length) return null;
  return (
    <div className="fac-photo-grid">
      {photos.map((p, i) => (
        <div key={i} className="fac-photo" onClick={() => onSelect(i)}>
          <img src={p.src} alt={p.caption} className="fac-photo__img" />
          <div className="fac-photo__overlay">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="20" height="20">
              <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" strokeLinecap="round" />
            </svg>
          </div>
        </div>
      ))}
    </div>
  );
}

function SpecsSection({ specs, dark }) {
  if (!specs.length) return null;
  return (
    <section className={`fac-detail__specs${dark ? ' fac-detail__specs--dark' : ''}`}>
      <div className="fac-detail__specs-inner">
        <p className={`fd-eyebrow${dark ? ' fd-eyebrow--light' : ''}`}>Specifications</p>
        <div className="specs-grid">
          {specs.map((s, i) => (
            <div key={i} className="spec-row">
              <span className="spec-row__label">{s.label}</span>
              <span className="spec-row__value">{s.value}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function VideoSection({ video, name }) {
  if (!video) return null;
  return (
    <section className="fac-detail__video">
      <div className="fac-detail__video-inner">
        <p className="fd-eyebrow">Video</p>
        <h2 className="fd-heading">See it in action.</h2>
        <div className="fac-video-wrap">
          <iframe src={video} title={name} allowFullScreen frameBorder="0" />
        </div>
      </div>
    </section>
  );
}

function ResearchSection({ research }) {
  if (!research.length) return null;
  return (
    <section className="fac-detail__research">
      <div className="fac-detail__research-inner">
        <div className="fac-detail__research-left">
          <p className="fd-eyebrow fd-eyebrow--light">Research</p>
          <h2 className="fd-heading fd-heading--light">What we study<br />here.</h2>
        </div>
        <ul className="research-list">
          {research.map((r, i) => (
            <li key={i} className="research-item">
              <span className="research-item__n">{String(i + 1).padStart(2, "0")}</span>
              <span className="research-item__text">{r}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function ResearchCards({ research, accent }) {
  if (!research.length) return null;
  return (
    <section className="fac-research-cards">
      <div className="fac-research-cards__inner">
        <p className="fd-eyebrow">Research</p>
        <h2 className="fd-heading">What we study here.</h2>
        <div className="fac-research-cards__grid">
          {research.map((r, i) => (
            <div key={i} className="fac-research-card" style={{ borderTopColor: accent }}>
              <span className="fac-research-card__n" style={{ color: accent }}>{String(i + 1).padStart(2, '0')}</span>
              <p className="fac-research-card__text">{r}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ── STANDARD layout (current design) ────────────────────────────────── */

function StandardLayout({ facility, setLightbox }) {
  return (
    <>
      {/* HERO */}
      <section className="fac-detail__hero" style={{ "--accent": facility.accent }}>
        <div className="fac-detail__hero-img-wrap">
          <img src={facility.photos[0]?.src} alt={facility.name} className="fac-detail__hero-img" />
          <div className="fac-detail__hero-scrim" />
        </div>
        <div className="fac-detail__hero-content">
          <BackLink />
          <span className="fac-detail__tag" style={{ color: facility.accent }}>{facility.tag}</span>
          <h1 className="fac-detail__name">{facility.name}</h1>
        </div>
      </section>

      {/* OVERVIEW */}
      <section className="fac-detail__overview">
        <div className="fac-detail__overview-inner">
          <div className="fac-detail__overview-left">
            <p className="fd-eyebrow">Overview</p>
            <h2 className="fd-heading">About this facility.</h2>
          </div>
          <div className="fac-detail__overview-right">
            {facility.overview.split("\n\n").map((para, i) => (
              <p key={i} className="fac-detail__para">{para}</p>
            ))}
          </div>
        </div>
      </section>

      <SpecsSection specs={facility.specs} />

      {/* PHOTO GALLERY */}
      {facility.photos.length > 0 && (
        <section className="fac-detail__gallery">
          <div className="fac-detail__gallery-inner">
            <p className="fd-eyebrow">Gallery</p>
            <h2 className="fd-heading">Photos.</h2>
            <PhotoGrid photos={facility.photos} onSelect={setLightbox} />
          </div>
        </section>
      )}

      <VideoSection video={facility.video} name={facility.name} />
      <ResearchSection research={facility.research} />
      <BackButton />
    </>
  );
}

/* ── GALLERY-FIRST layout (full-bleed hero, gallery right after, cards) ── */

function GalleryLayout({ facility, setLightbox }) {
  return (
    <>
      {/* FULL-BLEED HERO */}
      <section className="fac-detail__hero fac-detail__hero--gallery" style={{ "--accent": facility.accent }}>
        <div className="fac-detail__hero-img-wrap">
          <img src={facility.photos[0]?.src} alt={facility.name} className="fac-detail__hero-img" />
          <div className="fac-detail__hero-scrim fac-detail__hero-scrim--gallery" />
        </div>
        <div className="fac-detail__hero-content fac-detail__hero-content--gallery">
          <BackLink />
          <span className="fac-detail__tag" style={{ color: facility.accent }}>{facility.tag}</span>
          <h1 className="fac-detail__name fac-detail__name--gallery">{facility.name}</h1>
          <p className="fac-hero-tagline">{facility.overview.split('\n\n')[0]}</p>
        </div>
      </section>

      {/* PHOTO GALLERY (prominent, leads the page) */}
      {facility.photos.length > 1 && (
        <section className="fac-detail__gallery fac-detail__gallery--prominent">
          <div className="fac-detail__gallery-inner">
            <p className="fd-eyebrow">Gallery</p>
            <div className="fac-photo-grid fac-photo-grid--featured">
              {facility.photos.map((p, i) => (
                <div key={i} className={`fac-photo ${i === 0 ? 'fac-photo--featured' : ''}`} onClick={() => setLightbox(i)}>
                  <img src={p.src} alt={p.caption} className="fac-photo__img" />
                  <div className="fac-photo__overlay">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="20" height="20">
                      <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" strokeLinecap="round" />
                    </svg>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* OVERVIEW */}
      <section className="fac-detail__overview fac-detail__overview--gallery">
        <div className="fac-detail__overview-inner fac-detail__overview-inner--gallery">
          <div>
            <p className="fd-eyebrow">Overview</p>
            <h2 className="fd-heading">About this facility.</h2>
          </div>
          <div>
            {facility.overview.split("\n\n").map((para, i) => (
              <p key={i} className="fac-detail__para">{para}</p>
            ))}
          </div>
        </div>
      </section>

      <ResearchCards research={facility.research} accent={facility.accent} />
      <SpecsSection specs={facility.specs} dark />
      <VideoSection video={facility.video} name={facility.name} />
      <BackButton />
    </>
  );
}

/* ── MINIMAL layout (text-first, compact header, no big hero photo) ──── */

function MinimalLayout({ facility, setLightbox }) {
  return (
    <>
      {/* SLIM HEADER */}
      <section className="fac-compact-header" style={{ "--accent": facility.accent }}>
        <div className="fac-compact-header__inner">
          <BackLink />
          <span className="fac-detail__tag" style={{ color: facility.accent }}>{facility.tag}</span>
          <h1 className="fac-compact-title">{facility.name}</h1>
        </div>
      </section>

      {/* OVERVIEW + SPECS side by side */}
      <section className="fac-compact-body">
        <div className="fac-compact-body__inner">
          <div className="fac-compact-main">
            <p className="fd-eyebrow">Overview</p>
            {facility.overview.split("\n\n").map((para, i) => (
              <p key={i} className="fac-detail__para">{para}</p>
            ))}

            {facility.research.length > 0 && (
              <>
                <p className="fd-eyebrow" style={{ marginTop: 40 }}>Research</p>
                <ul className="fac-compact-research">
                  {facility.research.map((r, i) => (
                    <li key={i} className="fac-compact-research__item">
                      <span className="fac-compact-research__dot" style={{ background: facility.accent }} />
                      {r}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>

          <aside className="fac-compact-side">
            {facility.photos[0] && (
              <div className="fac-compact-cover" onClick={() => setLightbox(0)}>
                <img src={facility.photos[0].src} alt={facility.name} className="fac-compact-cover__img" />
              </div>
            )}

            {facility.specs.length > 0 && (
              <div className="fac-compact-specs">
                <p className="fd-eyebrow">Specs</p>
                {facility.specs.map((s, i) => (
                  <div key={i} className="fac-compact-spec">
                    <span className="fac-compact-spec__label">{s.label}</span>
                    <span className="fac-compact-spec__value">{s.value}</span>
                  </div>
                ))}
              </div>
            )}
          </aside>
        </div>
      </section>

      {/* REMAINING PHOTOS */}
      {facility.photos.length > 1 && (
        <section className="fac-detail__gallery">
          <div className="fac-detail__gallery-inner">
            <p className="fd-eyebrow">Gallery</p>
            <PhotoGrid photos={facility.photos} onSelect={setLightbox} />
          </div>
        </section>
      )}

      <VideoSection video={facility.video} name={facility.name} />
      <BackButton />
    </>
  );
}

/* ── Layout map ───────────────────────────────────────────────────────── */

const LAYOUTS = {
  standard: StandardLayout,
  gallery: GalleryLayout,
  minimal: MinimalLayout,
};

/* ── Root component ───────────────────────────────────────────────────── */

export default function FacilityDetail({ facility }) {
  const [lightbox, setLightbox] = useState(null);

  if (!facility) {
    return (
      <div className="fac-detail-404">
        <p>Facility not found.</p>
        <SmartLink href="/facilities">← Back to Facilities</SmartLink>
      </div>
    );
  }

  const Layout = LAYOUTS[facility.layout] || LAYOUTS.standard;

  return (
    <div className={`fac-detail fac-detail--${facility.layout || 'standard'}`}>
      <Layout facility={facility} setLightbox={setLightbox} />
      <Lightbox photos={facility.photos} lightbox={lightbox} setLightbox={setLightbox} />
    </div>
  );
}
