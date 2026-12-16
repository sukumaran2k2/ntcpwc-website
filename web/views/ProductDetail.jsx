'use client';

import { useState } from "react";
import SmartLink from '@/components/SmartLink';

/* ── Shared pieces ────────────────────────────────────────────────────── */

function BackLink() {
  return (
    <SmartLink href="/products" className="pd-back">
      <svg viewBox="0 0 20 20" fill="currentColor" width="14" height="14">
        <path fillRule="evenodd" d="M17 10a.75.75 0 01-.75.75H5.612l4.158 3.96a.75.75 0 11-1.04 1.08l-5.5-5.25a.75.75 0 010-1.08l5.5-5.25a.75.75 0 111.04 1.08L5.612 9.25H16.25A.75.75 0 0117 10z" clipRule="evenodd" />
      </svg>
      All Products
    </SmartLink>
  );
}

function BackButton() {
  return (
    <section className="pd-footer">
      <div className="pd-footer__inner">
        <SmartLink href="/products" className="pd-back-btn">
          <svg viewBox="0 0 20 20" fill="currentColor" width="14" height="14">
            <path fillRule="evenodd" d="M17 10a.75.75 0 01-.75.75H5.612l4.158 3.96a.75.75 0 11-1.04 1.08l-5.5-5.25a.75.75 0 010-1.08l5.5-5.25a.75.75 0 111.04 1.08L5.612 9.25H16.25A.75.75 0 0117 10z" clipRule="evenodd" />
          </svg>
          Back to all products
        </SmartLink>
      </div>
    </section>
  );
}

function Lightbox({ photos, lightbox, setLightbox }) {
  if (lightbox === null) return null;
  return (
    <div className="pd-lightbox" onClick={() => setLightbox(null)}>
      <div className="pd-lightbox__inner" onClick={(e) => e.stopPropagation()}>
        <button className="pd-lightbox__close" onClick={() => setLightbox(null)}>×</button>
        <img src={photos[lightbox].src} alt={photos[lightbox].caption} className="pd-lightbox__img" />
        <p className="pd-lightbox__cap">{photos[lightbox].caption}</p>
        <div className="pd-lightbox__nav">
          <button onClick={() => setLightbox((lightbox - 1 + photos.length) % photos.length)}>←</button>
          <span>{lightbox + 1} / {photos.length}</span>
          <button onClick={() => setLightbox((lightbox + 1) % photos.length)}>→</button>
        </div>
      </div>
    </div>
  );
}

function PhotoGrid({ photos, onSelect }) {
  return (
    <div className="pd-photo-grid">
      {photos.map((p, i) => (
        <div key={i} className="pd-photo" onClick={() => onSelect(i)}>
          <img src={p.src} alt={p.caption} className="pd-photo__img" />
          <div className="pd-photo__overlay">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="20" height="20">
              <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" strokeLinecap="round" />
            </svg>
          </div>
        </div>
      ))}
    </div>
  );
}

function ImplementationSection({ implementations, accent }) {
  if (!implementations || implementations.length === 0) return null;
  return (
    <section className="pd-implementation" style={{ "--accent": accent }}>
      <div className="pd-implementation__inner">
        <p className="pd-eyebrow">Current Implementation</p>
        <h2 className="pd-heading">Where it's deployed.</h2>
        <div className="pd-impl-grid">
          {implementations.map((s, i) => (
            <div key={i} className="pd-impl-row">
              <span className="pd-impl-row__label">{s.label}</span>
              <span className="pd-impl-row__value">{s.value}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function VideoSection({ video }) {
  if (!video || video.length === 0) return null;
  return (
    <section className="pd-video">
      <div className="pd-video__inner">
        <p className="pd-eyebrow">Video</p>
        <h2 className="pd-heading">See it in action.</h2>
        <div className="pd-video-grid">
          {video.map((v, i) => (
            <div key={i} className="pd-video-item">
              <video className="pd-video-player" controls src={v.src} />
              <p className="pd-video-caption">{v.caption}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ── STANDARD layout (current design) ────────────────────────────────── */

function StandardLayout({ product, lightbox, setLightbox }) {
  return (
    <>
      {/* HERO */}
      <section className="pd-hero" style={{ "--accent": product.accent }}>
        <div className="pd-hero__img-wrap">
          <img src={product.photos[0]?.src} alt={product.name} className="pd-hero__img" />
          <div className="pd-hero__scrim" />
        </div>
        <div className="pd-hero__content">
          <BackLink />
          <span className="pd-tag" style={{ color: product.accent }}>{product.tag}</span>
          <h1 className="pd-name">{product.name}</h1>
        </div>
      </section>

      {/* OVERVIEW */}
      <section className="pd-overview">
        <div className="pd-overview__inner">
          <div className="pd-overview__left">
            <p className="pd-eyebrow">Overview</p>
            <h2 className="pd-heading">About this product.</h2>
          </div>
          <div className="pd-overview__right">
            {product.overview.split("\n\n").map((para, i) => (
              <p key={i} className="pd-para">{para}</p>
            ))}
          </div>
        </div>
      </section>

      {/* SPECS */}
      <section className="pd-specs">
        <div className="pd-specs__inner">
          <p className="pd-eyebrow">Specifications</p>
          <div className="pd-specs-grid">
            {product.specs.map((s, i) => (
              <div key={i} className="pd-spec-row">
                <span className="pd-spec-row__label">{s.label}</span>
                <span className="pd-spec-row__value">{s.value}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section className="pd-features">
        <div className="pd-features__inner">
          <div className="pd-features__left">
            <p className="pd-eyebrow pd-eyebrow--light">Key Features</p>
            <h2 className="pd-heading pd-heading--light">What it does.</h2>
          </div>
          <ul className="pd-feat-list">
            {product.features.map((f, i) => (
              <li key={i} className="pd-feat-item">
                <span className="pd-feat-item__n" style={{ color: product.accent }}>{String(i + 1).padStart(2, "0")}</span>
                <span className="pd-feat-item__text">{f}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <ImplementationSection implementations={product.implementations} accent={product.accent} />

      {/* GALLERY */}
      <section className="pd-gallery">
        <div className="pd-gallery__inner">
          <p className="pd-eyebrow">Gallery</p>
          <h2 className="pd-heading">Photos.</h2>
          <PhotoGrid photos={product.photos} onSelect={setLightbox} />
        </div>
      </section>

      <VideoSection video={product.video} />
      <BackButton />
    </>
  );
}

/* ── SHOWCASE layout (full-bleed hero, gallery first, feature cards) ── */

function ShowcaseLayout({ product, lightbox, setLightbox }) {
  return (
    <>
      {/* FULL-BLEED HERO */}
      <section className="pd-hero pd-hero--showcase" style={{ "--accent": product.accent }}>
        <div className="pd-hero__img-wrap">
          <img src={product.photos[0]?.src} alt={product.name} className="pd-hero__img" />
          <div className="pd-hero__scrim pd-hero__scrim--showcase" />
        </div>
        <div className="pd-hero__content pd-hero__content--showcase">
          <BackLink />
          <span className="pd-tag" style={{ color: product.accent }}>{product.tag}</span>
          <h1 className="pd-name pd-name--showcase">{product.name}</h1>
          <p className="pd-hero-tagline">{product.overview.split('\n\n')[0]}</p>
        </div>
      </section>

      {/* PHOTO GALLERY (prominent) */}
      {product.photos.length > 1 && (
        <section className="pd-gallery pd-gallery--showcase">
          <div className="pd-gallery__inner">
            <p className="pd-eyebrow">Gallery</p>
            <div className="pd-photo-grid pd-photo-grid--showcase">
              {product.photos.map((p, i) => (
                <div key={i} className={`pd-photo ${i === 0 ? 'pd-photo--featured' : ''}`} onClick={() => setLightbox(i)}>
                  <img src={p.src} alt={p.caption} className="pd-photo__img" />
                  <div className="pd-photo__overlay">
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
      <section className="pd-overview pd-overview--showcase">
        <div className="pd-overview__inner pd-overview__inner--showcase">
          <div>
            <p className="pd-eyebrow">Overview</p>
            <h2 className="pd-heading">About this product.</h2>
          </div>
          <div>
            {product.overview.split("\n\n").map((para, i) => (
              <p key={i} className="pd-para">{para}</p>
            ))}
          </div>
        </div>
      </section>

      {/* FEATURES as cards */}
      {product.features.length > 0 && (
        <section className="pd-feat-cards">
          <div className="pd-feat-cards__inner">
            <p className="pd-eyebrow">Key Features</p>
            <h2 className="pd-heading">What makes it stand out.</h2>
            <div className="pd-feat-cards__grid">
              {product.features.map((f, i) => (
                <div key={i} className="pd-feat-card" style={{ borderTopColor: product.accent }}>
                  <span className="pd-feat-card__n" style={{ color: product.accent }}>{String(i + 1).padStart(2, '0')}</span>
                  <p className="pd-feat-card__text">{f}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      <ImplementationSection implementations={product.implementations} accent={product.accent} />

      {/* SPECS */}
      {product.specs.length > 0 && (
        <section className="pd-specs pd-specs--showcase">
          <div className="pd-specs__inner">
            <p className="pd-eyebrow">Specifications</p>
            <div className="pd-specs-cards">
              {product.specs.map((s, i) => (
                <div key={i} className="pd-spec-card">
                  <span className="pd-spec-card__label">{s.label}</span>
                  <span className="pd-spec-card__value">{s.value}</span>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      <VideoSection video={product.video} />
      <BackButton />
    </>
  );
}

/* ── COMPACT layout (single-column, specs beside overview) ───────────── */

function CompactLayout({ product, lightbox, setLightbox }) {
  return (
    <>
      {/* SLIM HEADER (optionally with a banner photo behind it) */}
      <section
        className={`pd-compact-header${product.bannerImage ? ' pd-compact-header--photo' : ''}`}
        style={{ "--accent": product.accent }}
      >
        {product.bannerImage && (
          <div className="pd-compact-header__img-wrap">
            <img src={product.bannerImage} alt="" className="pd-compact-header__img" />
          </div>
        )}
        <div className="pd-compact-header__inner">
          <BackLink />
          {!product.bannerImage && (
            <>
              <span className="pd-tag" style={{ color: product.accent }}>{product.tag}</span>
              <h1 className="pd-compact-title">{product.name}</h1>
            </>
          )}
        </div>
      </section>

      {/* OVERVIEW + SPECS side by side */}
      <section className="pd-compact-body">
        <div className="pd-compact-body__inner">
          <div className="pd-compact-main">
            <p className="pd-eyebrow">Overview</p>
            {product.overview.split("\n\n").map((para, i) => (
              <p key={i} className="pd-para">{para}</p>
            ))}

            {product.features.length > 0 && (
              <>
                <p className="pd-eyebrow" style={{ marginTop: 40 }}>Key Features</p>
                <ul className="pd-compact-feat">
                  {product.features.map((f, i) => (
                    <li key={i} className="pd-compact-feat__item">
                      <span className="pd-compact-feat__dot" style={{ background: product.accent }} />
                      {f}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>

          <aside className="pd-compact-side">
            {product.photos[0] && (
              <div className="pd-compact-cover" onClick={() => setLightbox(0)}>
                <img src={product.photos[0].src} alt={product.name} className="pd-compact-cover__img" />
              </div>
            )}

            {product.specs.length > 0 && (
              <div className="pd-compact-specs">
                <p className="pd-eyebrow">Specs</p>
                {product.specs.map((s, i) => (
                  <div key={i} className="pd-compact-spec">
                    <span className="pd-compact-spec__label">{s.label}</span>
                    <span className="pd-compact-spec__value">{s.value}</span>
                  </div>
                ))}
              </div>
            )}
          </aside>
        </div>
      </section>

      <ImplementationSection implementations={product.implementations} accent={product.accent} />

      {/* REMAINING PHOTOS */}
      {product.photos.length > 1 && (
        <section className="pd-gallery">
          <div className="pd-gallery__inner">
            <p className="pd-eyebrow">Gallery</p>
            <PhotoGrid photos={product.photos} onSelect={setLightbox} />
          </div>
        </section>
      )}

      <VideoSection video={product.video} />
      <BackButton />
    </>
  );
}

/* ── Layout map ───────────────────────────────────────────────────────── */

const LAYOUTS = {
  standard: StandardLayout,
  showcase: ShowcaseLayout,
  compact: CompactLayout,
};

/* ── Root component ───────────────────────────────────────────────────── */

export default function ProductDetail({ product }) {
  const [lightbox, setLightbox] = useState(null);

  if (!product) {
    return (
      <div className="pd-404">
        <p>Product not found.</p>
        <SmartLink href="/products">← Back to Products</SmartLink>
      </div>
    );
  }

  const Layout = LAYOUTS[product.layout] || LAYOUTS.standard;

  return (
    <div className={`pd-page pd-page--${product.layout || 'standard'}`}>
      <Layout product={product} lightbox={lightbox} setLightbox={setLightbox} />
      <Lightbox photos={product.photos} lightbox={lightbox} setLightbox={setLightbox} />
    </div>
  );
}
