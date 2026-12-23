'use client';

import { useState, useRef, useEffect } from "react";
import SmartLink from '@/components/SmartLink';

/* ── Shared pieces ────────────────────────────────────────────────────── */

// Continuously auto-scrolls a horizontally-scrolling row while `enabled`, pausing
// on hover. The row's children are expected to be rendered twice back-to-back
// (two identical sets) when enabled, so once the first set has scrolled fully
// past, snapping back by exactly one set's width lands on an identical-looking
// position — a seamless loop with no end-of-row stall or smooth-scroll flicker.
//
// Uses requestAnimationFrame (not setInterval) so it costs nothing while the
// tab is backgrounded — browsers automatically throttle/suspend rAF there —
// and is additionally paused via IntersectionObserver whenever the row is
// scrolled out of view, so an idle carousel never burns CPU or battery.
// Only a single rAF loop and a couple of listeners are ever alive at once,
// all torn down on unmount/disable, so there is nothing to leak or accumulate.
const AUTO_SCROLL_SPEED = 40; // px / second

function useAutoScroll(ref, enabled) {
  useEffect(() => {
    if (!enabled) return;
    const el = ref.current;
    if (!el) return;

    let paused = false;
    let visible = true;
    let lastTime = null;
    let rafId = requestAnimationFrame(tick);

    function tick(time) {
      if (lastTime === null) lastTime = time;
      const dt = Math.min(time - lastTime, 100) / 1000; // clamp in case of a long stall/tab switch
      lastTime = time;
      if (!paused && visible) {
        const setWidth = el.scrollWidth / 2;
        if (setWidth > 0) {
          el.scrollLeft += AUTO_SCROLL_SPEED * dt;
          if (el.scrollLeft >= setWidth) el.scrollLeft -= setWidth;
        }
      }
      rafId = requestAnimationFrame(tick);
    }

    const pause = () => { paused = true; };
    const resume = () => { paused = false; };
    el.addEventListener('mouseenter', pause);
    el.addEventListener('mouseleave', resume);

    const io = typeof IntersectionObserver !== 'undefined'
      ? new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; }, { threshold: 0.1 })
      : null;
    io?.observe(el);

    return () => {
      cancelAnimationFrame(rafId);
      el.removeEventListener('mouseenter', pause);
      el.removeEventListener('mouseleave', resume);
      io?.disconnect();
    };
  }, [ref, enabled]);
}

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

function InquiryForm({ productName, productSlug }) {
  const [fields, setFields] = useState({ name: "", email: "", message: "" });
  const [status, setStatus] = useState("idle"); // idle | sending | sent | error
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setStatus("sending");
    setError("");
    try {
      const res = await fetch("/api/inquiry", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...fields, productName, productSlug }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Something went wrong. Please try again later.");
      setStatus("sent");
    } catch (err) {
      setStatus("error");
      setError(err.message);
    }
  }

  if (status === "sent") {
    return (
      <div className="pd-compact-cta__sent">
        <p className="pd-compact-cta__sent-title">Thank you.</p>
        <p className="pd-compact-cta__sent-sub">Your message has been sent. Our team will get back to you shortly.</p>
      </div>
    );
  }

  return (
    <form className="pd-compact-cta__form" onSubmit={handleSubmit}>
      <label className="pd-compact-cta__field">
        <span>Name</span>
        <input
          type="text"
          required
          value={fields.name}
          onChange={(e) => setFields({ ...fields, name: e.target.value })}
        />
      </label>
      <label className="pd-compact-cta__field">
        <span>Email</span>
        <input
          type="email"
          required
          value={fields.email}
          onChange={(e) => setFields({ ...fields, email: e.target.value })}
        />
      </label>
      <label className="pd-compact-cta__field">
        <span>Message</span>
        <textarea
          required
          rows={4}
          value={fields.message}
          onChange={(e) => setFields({ ...fields, message: e.target.value })}
        />
      </label>
      {status === "error" && <p className="pd-compact-cta__error">{error}</p>}
      <button type="submit" className="pd-compact-cta__btn" disabled={status === "sending"}>
        {status === "sending" ? "Sending…" : "Send message"}
      </button>
    </form>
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

function ImplementationSection({ implementations, accent, className }) {
  const gridRef = useRef(null);
  const canSlide = (implementations?.length || 0) > 4;
  useAutoScroll(gridRef, canSlide);
  if (!implementations || implementations.length === 0) return null;
  const scroll = (dir) => {
    const el = gridRef.current;
    if (!el) return;
    const row = el.querySelector('.pd-impl-row');
    const step = (row?.offsetWidth || 260) + 20;
    el.scrollBy({ left: dir * step, behavior: 'smooth' });
  };
  // The bleed trick widens the section to use the space under the sticky sidebar,
  // which only looks right for a wrapping grid — a sliding row doesn't need the
  // extra width and would scroll underneath that sidebar instead. It still needs
  // the left-margin correction so its content lines up with Key Features above it.
  const sectionClass = canSlide ? className?.replace('--bleed', '--align') : className;
  const rows = canSlide ? [...implementations, ...implementations] : implementations;
  return (
    <section className={`pd-implementation${sectionClass ? ` ${sectionClass}` : ''}`} style={{ "--accent": accent }}>
      <div className="pd-implementation__inner">
        <p className="pd-eyebrow">Current Implementation</p>
        <h2 className="pd-heading">Where it's deployed.</h2>
        <div className="pd-impl-grid-wrap">
          {canSlide && (
            <button type="button" className="pd-impl-arrow pd-impl-arrow--prev" onClick={() => scroll(-1)} aria-label="Previous">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none"><path d="M15 18l-6-6 6-6" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
          )}
          <div className={`pd-impl-grid${canSlide ? ' pd-impl-grid--scroll' : ''}`} ref={gridRef}>
            {rows.map((s, i) => (
              <div key={i} className="pd-impl-row">
                {s.logo && <img src={s.logo} alt="" className="pd-impl-row__logo" />}
                <span className="pd-impl-row__label">{s.label}</span>
                <span className="pd-impl-row__value">{s.value}</span>
              </div>
            ))}
          </div>
          {canSlide && (
            <button type="button" className="pd-impl-arrow pd-impl-arrow--next" onClick={() => scroll(1)} aria-label="Next">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none"><path d="M9 6l6 6-6 6" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
          )}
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

function CompactMediaSection({ photos, video, onSelect }) {
  const hasPhotos = photos && photos.length > 1;
  const hasVideo = video && video.length > 0;
  if (!hasPhotos && !hasVideo) return null;

  const renderPhoto = (p, i, key) => (
    <div key={key} className="pd-photo" onClick={() => onSelect(i)}>
      <img src={p.src} alt={p.caption} className="pd-photo__img" />
      <div className="pd-photo__overlay">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="20" height="20">
          <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" strokeLinecap="round" />
        </svg>
      </div>
    </div>
  );
  const renderVideo = (v, key) => (
    <div key={key} className="pd-photo pd-photo--video">
      <video className="pd-photo__img" controls src={v.src} />
    </div>
  );

  // A wrapping grid works fine for a handful of items; once there's enough
  // media to need real scrolling, swap to a continuously drifting reel instead
  // of reusing the implementation section's click-to-slide pattern — a calmer,
  // ambient way to browse a gallery versus a controls-driven deployment list.
  const itemCount = (hasPhotos ? photos.length : 0) + (hasVideo ? video.length : 0);
  const canReel = itemCount > 4;

  return (
    <section className="pd-gallery">
      <div className="pd-gallery__inner">
        <p className="pd-eyebrow">Gallery &amp; Video</p>
        {canReel ? (
          <div className="pd-gallery__viewport">
            <div className="pd-photo-grid pd-photo-grid--reel">
              {hasPhotos && photos.map((p, i) => renderPhoto(p, i, `s0-photo-${i}`))}
              {hasVideo && video.map((v, i) => renderVideo(v, `s0-video-${i}`))}
              {hasPhotos && photos.map((p, i) => renderPhoto(p, i, `s1-photo-${i}`))}
              {hasVideo && video.map((v, i) => renderVideo(v, `s1-video-${i}`))}
            </div>
          </div>
        ) : (
          <div className="pd-photo-grid">
            {hasPhotos && photos.map((p, i) => renderPhoto(p, i, `photo-${i}`))}
            {hasVideo && video.map((v, i) => renderVideo(v, `video-${i}`))}
          </div>
        )}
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
  const [openFaq, setOpenFaq] = useState(null);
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
            <div className="pd-compact-overview">
              <p className="pd-eyebrow">Overview</p>
              {product.overview.split("\n\n").map((para, i) => (
                <p key={i} className="pd-para">{para}</p>
              ))}
            </div>

            {product.features.length > 0 && (
              <div className="pd-compact-features-block">
                <p className="pd-eyebrow" style={{ marginTop: 40 }}>Key Features</p>
                <ul className="pd-compact-feat">
                  {product.features.map((f, i) => (
                    <li key={i} className="pd-compact-feat__item">
                      <span className="pd-compact-feat__dot" style={{ background: product.accent }} />
                      {f}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <ImplementationSection
              implementations={product.implementations}
              accent={product.accent}
              className="pd-implementation--bleed"
            />
          </div>

          <aside className="pd-compact-side">
            {(product.cover || product.photos[0]) && (
              <div
                className="pd-compact-cover"
                onClick={product.cover ? undefined : () => setLightbox(0)}
                style={product.cover ? { cursor: 'default' } : undefined}
              >
                <img
                  src={product.cover || product.photos[0].src}
                  alt={product.name}
                  className="pd-compact-cover__img"
                />
              </div>
            )}

            {product.brochure && (
              <div className="pd-compact-brochure">
                <span className="pd-compact-brochure__icon" aria-hidden="true">⬇</span>
                <span className="pd-compact-brochure__text">
                  <span className="pd-compact-brochure__title">Brochure available</span>
                  <span className="pd-compact-brochure__sub">PDF &middot; product overview</span>
                </span>
                <span className="pd-compact-brochure__actions">
                  <a href={product.brochure} target="_blank" rel="noopener noreferrer" className="pd-compact-brochure__btn">
                    View
                  </a>
                  <a href={product.brochure} download className="pd-compact-brochure__btn pd-compact-brochure__btn--solid">
                    Download
                  </a>
                </span>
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

      {/* GALLERY + VIDEO combined */}
      <CompactMediaSection photos={product.photos} video={product.video} onSelect={setLightbox} />

      <section className="pd-compact-faq" style={{ "--accent": product.accent }}>
        <div className="pd-compact-faq__row">
          {product.faqs.length > 0 && (
            <div className="pd-compact-faq__inner">
              <p className="pd-eyebrow">FAQ</p>
              <h2 className="pd-heading" style={{ marginBottom: 16 }}>Frequently asked questions.</h2>
              {product.faqs.map((f, i) => (
                <div key={i} className={`pd-compact-faq__item${openFaq === i ? ' pd-compact-faq__item--open' : ''}`}>
                  <button
                    type="button"
                    className="pd-compact-faq__q"
                    onClick={() => setOpenFaq(openFaq === i ? null : i)}
                  >
                    <span>{f.question}</span>
                    <span className="pd-compact-faq__icon">{openFaq === i ? '−' : '+'}</span>
                  </button>
                  <div className="pd-compact-faq__a-wrap">
                    <p className="pd-compact-faq__a">{f.answer}</p>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="pd-compact-cta">
            <p className="pd-eyebrow">Contact</p>
            <h2 className="pd-compact-cta__title">Interested in deploying {product.name} at your port?</h2>
            <p className="pd-compact-cta__sub">Get in touch with our team to discuss your requirements.</p>
            <InquiryForm productName={product.name} productSlug={product.slug} />
          </div>
        </div>
      </section>

      <BackButton />
    </>
  );
}

/* ── FEATURE layout (hero photo, icon grids, port map, benefits) ─────── */

const FX_ICONS = {
  waves: (
    <>
      <path d="M2 8c1.6-1.6 3.2-1.6 4.8 0s3.2 1.6 4.8 0 3.2-1.6 4.8 0 3.2 1.6 4.8 0" />
      <path d="M2 15c1.6-1.6 3.2-1.6 4.8 0s3.2 1.6 4.8 0 3.2-1.6 4.8 0 3.2 1.6 4.8 0" />
    </>
  ),
  ship: (
    <>
      <path d="M3 18l1.2-5.5h15.6L21 18" />
      <path d="M6.5 12.5V5h4l3 3h4" />
      <path d="M2 21c2 1 4 1 6 0s4-1 6 0 4 1 6 0 4-1 6 0" />
    </>
  ),
  chart: (
    <>
      <rect x="4" y="13" width="3.2" height="7" rx="0.5" />
      <rect x="10.4" y="9" width="3.2" height="11" rx="0.5" />
      <rect x="16.8" y="4" width="3.2" height="16" rx="0.5" />
    </>
  ),
  calendar: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <line x1="3" y1="10" x2="21" y2="10" />
      <line x1="8" y1="2.5" x2="8" y2="6.5" />
      <line x1="16" y1="2.5" x2="16" y2="6.5" />
    </>
  ),
  pilot: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8" />
    </>
  ),
  mobile: (
    <>
      <rect x="7" y="2" width="10" height="20" rx="2" />
      <line x1="11" y1="18" x2="13" y2="18" />
    </>
  ),
  gear: (
    <>
      <circle cx="12" cy="12" r="3.2" />
      <path d="M12 3v3.4M12 17.6V21M4.9 4.9l2.4 2.4M16.7 16.7l2.4 2.4M3 12h3.4M17.6 12H21M4.9 19.1l2.4-2.4M16.7 7.3l2.4-2.4" />
    </>
  ),
  shield: (
    <>
      <path d="M12 2.5l7.5 3.4v5.6c0 4.8-3.2 8-7.5 9.5-4.3-1.5-7.5-4.7-7.5-9.5V5.9L12 2.5z" />
      <path d="M8.7 12l2.3 2.3 4.3-4.6" />
    </>
  ),
  'trending-up': (
    <>
      <polyline points="3 17 9.5 10.5 13.5 14.5 21 7" />
      <polyline points="14.5 7 21 7 21 13.5" />
    </>
  ),
  package: (
    <>
      <path d="M21 16V8a2 2 0 0 0-1-1.7l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.7l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
      <polyline points="3.3 7 12 12 20.7 7" />
      <line x1="12" y1="22" x2="12" y2="12" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <polyline points="12 7 12 12 15.5 15" />
    </>
  ),
  leaf: (
    <>
      <path d="M5 21c0-9.4 6.6-16 16-16 0 9.4-6.6 16-16 16z" />
      <path d="M5 21c3.2-3.2 6.4-6.4 11-11" />
    </>
  ),
  crane: (
    <>
      <path d="M4 20.5h16" />
      <path d="M6.5 20.5V4l12 6" />
      <path d="M18.5 10v5.5" />
      <path d="M18.5 15.5l-2.3 2.3" />
    </>
  ),
};

function FxIcon({ name, size = 22 }) {
  const body = FX_ICONS[name];
  if (!body) return null;
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      {body}
    </svg>
  );
}

const FX_MAP_BOUNDS = { n: 37.5, s: 5.0, w: 67.0, e: 99.0 };
const FX_PORT_COORDS = {
  'chennai port': { lat: 13.0827, lon: 80.2707 },
  'deendayal port': { lat: 23.0225, lon: 70.2208 },
  'kandla port': { lat: 23.0225, lon: 70.2208 },
  'kolkata port': { lat: 22.5726, lon: 88.3639 },
  'paradip port': { lat: 20.2648, lon: 86.6947 },
  'mumbai port': { lat: 18.948, lon: 72.837 },
  'v.o. chidambaranar port': { lat: 8.7642, lon: 78.1348 },
  'cochin port': { lat: 9.9658, lon: 76.2419 },
  'visakhapatnam port': { lat: 17.6868, lon: 83.2185 },
};

function fxMapPin(label) {
  const coords = FX_PORT_COORDS[(label || '').trim().toLowerCase()];
  if (!coords) return null;
  return {
    x: ((coords.lon - FX_MAP_BOUNDS.w) / (FX_MAP_BOUNDS.e - FX_MAP_BOUNDS.w)) * 100,
    y: ((FX_MAP_BOUNDS.n - coords.lat) / (FX_MAP_BOUNDS.n - FX_MAP_BOUNDS.s)) * 100,
  };
}

function FeatureLayout({ product, setLightbox }) {
  const overviewParagraphs = product.overview.split('\n\n').filter(Boolean).slice(0, 2);
  const aboutHighlights = [product.featureCards[0], product.featureCards[3], product.benefitCards[5]].filter(Boolean);
  const heroImg = product.bannerImage || product.cover;
  const [openFaq, setOpenFaq] = useState(null);
  const portsRef = useRef(null);
  const canSlidePorts = product.implementations.length > 4;
  const scrollPorts = (dir) => {
    const el = portsRef.current;
    if (!el) return;
    const card = el.querySelector('.pd-fx-port-card');
    const step = (card?.offsetWidth || 240) + 16;
    el.scrollBy({ left: dir * step, behavior: 'smooth' });
  };
  useAutoScroll(portsRef, canSlidePorts);
  const portCards = canSlidePorts ? [...product.implementations, ...product.implementations] : product.implementations;

  return (
    <>
      <section className="pd-fx-hero" style={{ "--accent": product.accent }}>
        <div className="pd-fx-hero__media">
          {heroImg && <img src={heroImg} alt="" className="pd-fx-hero__img" />}
          <div className="pd-fx-hero__back"><BackLink /></div>
        </div>
        <div className="pd-fx-hero__inner">
          {product.tag && <p className="pd-fx-hero__eyebrow">{product.tag}</p>}
          <h1 className="pd-fx-hero__title">{product.name}</h1>
          {product.tagline && <p className="pd-fx-hero__sub">{product.tagline}</p>}
          <div className="pd-fx-hero__ctas">
            <a href="#fx-features" className="pd-fx-hero__btn pd-fx-hero__btn--solid">Explore Features</a>
            <a href="#fx-contact" className="pd-fx-hero__btn pd-fx-hero__btn--outline">Contact Us</a>
          </div>
        </div>
      </section>

      <section className="pd-fx-about">
        <div className="pd-fx-about__inner">
          <div className="pd-fx-about__text">
            <p className="pd-eyebrow">About the Product</p>
            <h2 className="pd-heading">Smarter insights for safer navigation.</h2>
            {overviewParagraphs.map((p, i) => <p key={i} className="pd-fx-about__p">{p}</p>)}
          </div>
          {aboutHighlights.length > 0 && (
            <div className="pd-fx-about__panel">
              {aboutHighlights.map((h, i) => (
                <div key={i} className="pd-fx-about__item">
                  <span className="pd-fx-about__icon"><FxIcon name={h.icon} /></span>
                  <div>
                    <p className="pd-fx-about__item-title">{h.title}</p>
                    <p className="pd-fx-about__item-desc">{h.description}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {product.featureCards.length > 0 && (
        <section className="pd-fx-features" id="fx-features">
          <div className="pd-fx-features__inner">
            <p className="pd-eyebrow">Key Features &amp; Capabilities</p>
            <h2 className="pd-heading">Powerful features for port operations.</h2>
            <div className="pd-fx-features__grid">
              {product.featureCards.map((f, i) => (
                <div key={i} className="pd-fx-feature-card">
                  <span className="pd-fx-feature-card__icon"><FxIcon name={f.icon} /></span>
                  <p className="pd-fx-feature-card__title">{f.title}</p>
                  <p className="pd-fx-feature-card__desc">{f.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {product.implementations.length > 0 && (
        <section className="pd-fx-impl">
          <div className="pd-fx-impl__inner">
            <div className="pd-fx-impl__layout">
              <div className="pd-fx-impl__col">
                <p className="pd-eyebrow">Current Implementation &amp; Deployment</p>
                <h2 className="pd-heading">Proven across {product.implementations.length} major ports.</h2>
                <p className="pd-fx-impl__desc">
                  Implemented across {product.implementations.map((p) => p.label).join(', ')}, demonstrating real-world applicability across varied port conditions.
                </p>
              </div>
              <div className="pd-fx-impl__row">
                <div className="pd-fx-impl__ports-wrap">
                  {canSlidePorts && (
                    <button type="button" className="pd-fx-impl__arrow pd-fx-impl__arrow--prev" onClick={() => scrollPorts(-1)} aria-label="Previous ports">
                      <svg viewBox="0 0 24 24" width="16" height="16" fill="none"><path d="M15 18l-6-6 6-6" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                    </button>
                  )}
                  <div className={`pd-fx-impl__ports${canSlidePorts ? ' pd-fx-impl__ports--scroll' : ''}`} ref={portsRef}>
                    {portCards.map((p, i) => (
                      <div key={i} className="pd-fx-port-card">
                        {p.logo && <img src={p.logo} alt="" className="pd-fx-port-card__img" />}
                        <p className="pd-fx-port-card__name">{p.label}</p>
                        <p className="pd-fx-port-card__loc">{p.value}</p>
                      </div>
                    ))}
                  </div>
                  {canSlidePorts && (
                    <button type="button" className="pd-fx-impl__arrow pd-fx-impl__arrow--next" onClick={() => scrollPorts(1)} aria-label="Next ports">
                      <svg viewBox="0 0 24 24" width="16" height="16" fill="none"><path d="M9 6l6 6-6 6" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                    </button>
                  )}
                </div>
                <div className="pd-fx-map">
                  <img src="/assets/india-map.svg" alt="Map of India showing deployment locations" className="pd-fx-map__img" />
                  {product.implementations.map((p, i) => {
                    const pos = fxMapPin(p.label);
                    if (!pos) return null;
                    return (
                      <div key={i} className="pd-fx-map__pin" style={{ left: `${pos.x}%`, top: `${pos.y}%` }}>
                        <svg className="pd-fx-map__pin-icon" viewBox="0 0 24 28" width="14" height="16">
                          <path d="M12 0C6.48 0 2 4.48 2 10c0 7.5 10 18 10 18s10-10.5 10-18c0-5.52-4.48-10-10-10z" fill="currentColor" />
                          <circle cx="12" cy="10" r="4" fill="#fff" />
                        </svg>
                        <span className="pd-fx-map__label">{p.label}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {product.benefitCards.length > 0 && (
        <section className="pd-fx-benefits">
          <div className="pd-fx-benefits__inner">
            <div className="pd-fx-benefits__col">
              <p className="pd-eyebrow">Operational Benefits</p>
              <h2 className="pd-heading" style={{ marginBottom: 20 }}>Driving greater value.</h2>
              <div className="pd-fx-benefits__grid">
                {product.benefitCards.map((b, i) => (
                  <div key={i} className="pd-fx-benefit-item">
                    <span className="pd-fx-benefit-item__icon"><FxIcon name={b.icon} /></span>
                    <div>
                      <p className="pd-fx-benefit-item__title">{b.title}</p>
                      <p className="pd-fx-benefit-item__desc">{b.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="pd-fx-stat-card" style={{ "--accent": product.accent }}>
              <p className="pd-fx-stat-card__num">Real-Time, Every Transit</p>
              <p className="pd-fx-stat-card__desc">
                Continuously forecasts the maximum and minimum permissible under-keel clearance from live
                tide, wave, current and vessel motion data &mdash; giving pilots real-time visibility from
                berth to open water.
              </p>
              <div className="pd-fx-stat-card__footer">
                <p>Developed by</p>
                <p>National Technology Centre for Ports, Waterways and Coasts (NTCPWC)</p>
                <p>Indian Institute of Technology Madras</p>
              </div>
            </div>
          </div>
        </section>
      )}

      <CompactMediaSection photos={product.photos} video={product.video} onSelect={setLightbox} />

      <section className="pd-fx-contact" id="fx-contact">
        <div className="pd-compact-faq__row">
          {product.faqs.length > 0 && (
            <div className="pd-compact-faq__inner">
              <p className="pd-eyebrow">FAQ</p>
              <h2 className="pd-heading" style={{ marginBottom: 16 }}>Frequently asked questions.</h2>
              {product.faqs.map((f, i) => (
                <div key={i} className={`pd-compact-faq__item${openFaq === i ? ' pd-compact-faq__item--open' : ''}`}>
                  <button
                    type="button"
                    className="pd-compact-faq__q"
                    onClick={() => setOpenFaq(openFaq === i ? null : i)}
                  >
                    <span>{f.question}</span>
                    <span className="pd-compact-faq__icon">{openFaq === i ? '−' : '+'}</span>
                  </button>
                  <div className="pd-compact-faq__a-wrap">
                    <p className="pd-compact-faq__a">{f.answer}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
          <div className="pd-compact-cta">
            <p className="pd-eyebrow">Contact</p>
            <h2 className="pd-compact-cta__title">Interested in deploying {product.name} at your port?</h2>
            <p className="pd-compact-cta__sub">Get in touch with our team to discuss your requirements.</p>
            <InquiryForm productName={product.name} productSlug={product.slug} />
          </div>
        </div>
      </section>

      <BackButton />
    </>
  );
}

/* ── PORTAL layout (e-governance / digital platform products) ──────────── */

// Several of this site's overview fields are written as "Title line\nbody
// paragraph", with bullet lines ("• ...") grouped under their own title —
// a convention the other layouts ignore by just flattening every \n\n block
// into a plain <p>. For a software/portal product that structure carries the
// actual content (capabilities, schemes covered), so it's worth surfacing
// instead of discarding.
function parsePortalOverview(text) {
  return text.split('\n\n').filter(Boolean).map((block) => {
    const lines = block.split('\n').filter(Boolean);
    const hasHeading = lines.length > 1 && !lines[0].startsWith('•');
    const heading = hasHeading ? lines[0] : null;
    const rest = hasHeading ? lines.slice(1) : lines;
    const items = [];
    const paras = [];
    let para = [];
    rest.forEach((line) => {
      if (line.startsWith('•')) {
        if (para.length) { paras.push(para.join(' ')); para = []; }
        items.push(line.replace(/^•\s*/, ''));
      } else {
        para.push(line);
      }
    });
    if (para.length) paras.push(para.join(' '));
    return { heading, paras, items };
  });
}

function PortalLayout({ product, setLightbox }) {
  const overviewBlocks = parsePortalOverview(product.overview);
  const heroImg = product.bannerImage || product.cover;
  const [openFaq, setOpenFaq] = useState(null);

  return (
    <>
      <section className="pd-portal-hero" style={{ "--accent": product.accent }}>
        <div className="pd-portal-hero__media">
          {heroImg && <img src={heroImg} alt="" className="pd-portal-hero__img" />}
          <div className="pd-portal-hero__scrim" />
        </div>
        <div className="pd-portal-hero__back"><BackLink /></div>
        <div className="pd-portal-hero__inner">
          {product.tag && <p className="pd-portal-hero__eyebrow">{product.tag}</p>}
          <h1 className="pd-portal-hero__title">{product.name}</h1>
          {product.tagline && <p className="pd-portal-hero__sub">{product.tagline}</p>}
          <div className="pd-portal-hero__ctas">
            <a href="#portal-capabilities" className="pd-portal-hero__btn pd-portal-hero__btn--solid">View Capabilities</a>
            <a href="#portal-contact" className="pd-portal-hero__btn pd-portal-hero__btn--outline">Contact Us</a>
          </div>
        </div>
      </section>

      <section className="pd-portal-overview">
        <div className="pd-portal-overview__inner">
          <div className="pd-portal-overview__head">
            <p className="pd-eyebrow">Overview</p>
            <h2 className="pd-heading">How it works.</h2>
          </div>
          <div className="pd-portal-overview__blocks">
            {overviewBlocks.map((b, i) => (
              <div key={i} className="pd-portal-block">
                {b.heading && <h3 className="pd-portal-block__heading">{b.heading}</h3>}
                {b.paras.map((p, j) => <p key={j} className="pd-portal-block__p">{p}</p>)}
                {b.items.length > 0 && (
                  <ul className="pd-portal-block__list">
                    {b.items.map((it, j) => (
                      <li key={j} className="pd-portal-block__item">
                        <svg viewBox="0 0 20 20" fill="none" width="14" height="14" className="pd-portal-block__check">
                          <path d="M4 10.5l3.5 3.5L16 5.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                        <span>{it}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {product.features.length > 0 && (
        <section className="pd-portal-feats" id="portal-capabilities">
          <div className="pd-portal-feats__inner">
            <p className="pd-eyebrow">Key Features</p>
            <h2 className="pd-heading">Built for scale and oversight.</h2>
            <div className="pd-portal-feats__grid">
              {product.features.map((f, i) => (
                <div key={i} className="pd-portal-feat">
                  <span className="pd-portal-feat__icon">
                    <svg viewBox="0 0 20 20" fill="none" width="13" height="13">
                      <path d="M4 10.5l3.5 3.5L16 5.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </span>
                  <span className="pd-portal-feat__text">{f}</span>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* GALLERY + VIDEO combined */}
      <CompactMediaSection photos={product.photos} video={product.video} onSelect={setLightbox} />

      <section className="pd-compact-faq" style={{ "--accent": product.accent }}>
        <div className="pd-compact-faq__row">
          {product.faqs.length > 0 && (
            <div className="pd-compact-faq__inner">
              <p className="pd-eyebrow">FAQ</p>
              <h2 className="pd-heading" style={{ marginBottom: 16 }}>Frequently asked questions.</h2>
              {product.faqs.map((f, i) => (
                <div key={i} className={`pd-compact-faq__item${openFaq === i ? ' pd-compact-faq__item--open' : ''}`}>
                  <button
                    type="button"
                    className="pd-compact-faq__q"
                    onClick={() => setOpenFaq(openFaq === i ? null : i)}
                  >
                    <span>{f.question}</span>
                    <span className="pd-compact-faq__icon">{openFaq === i ? '−' : '+'}</span>
                  </button>
                  <div className="pd-compact-faq__a-wrap">
                    <p className="pd-compact-faq__a">{f.answer}</p>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="pd-compact-cta">
            <p className="pd-eyebrow">Contact</p>
            <h2 className="pd-compact-cta__title">Interested in deploying {product.name} at your port?</h2>
            <p className="pd-compact-cta__sub">Get in touch with our team to discuss your requirements.</p>
            <InquiryForm productName={product.name} productSlug={product.slug} />
          </div>
        </div>
      </section>

      <BackButton />
    </>
  );
}

/* ── FEATURE layout (hero photo, icon grids, port map, benefits) ─────── */

const FX_ICONS = {
  waves: (
    <>
      <path d="M2 8c1.6-1.6 3.2-1.6 4.8 0s3.2 1.6 4.8 0 3.2-1.6 4.8 0 3.2 1.6 4.8 0" />
      <path d="M2 15c1.6-1.6 3.2-1.6 4.8 0s3.2 1.6 4.8 0 3.2-1.6 4.8 0 3.2 1.6 4.8 0" />
    </>
  ),
  ship: (
    <>
      <path d="M3 18l1.2-5.5h15.6L21 18" />
      <path d="M6.5 12.5V5h4l3 3h4" />
      <path d="M2 21c2 1 4 1 6 0s4-1 6 0 4 1 6 0 4-1 6 0" />
    </>
  ),
  chart: (
    <>
      <rect x="4" y="13" width="3.2" height="7" rx="0.5" />
      <rect x="10.4" y="9" width="3.2" height="11" rx="0.5" />
      <rect x="16.8" y="4" width="3.2" height="16" rx="0.5" />
    </>
  ),
  calendar: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <line x1="3" y1="10" x2="21" y2="10" />
      <line x1="8" y1="2.5" x2="8" y2="6.5" />
      <line x1="16" y1="2.5" x2="16" y2="6.5" />
    </>
  ),
  pilot: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8" />
    </>
  ),
  mobile: (
    <>
      <rect x="7" y="2" width="10" height="20" rx="2" />
      <line x1="11" y1="18" x2="13" y2="18" />
    </>
  ),
  gear: (
    <>
      <circle cx="12" cy="12" r="3.2" />
      <path d="M12 3v3.4M12 17.6V21M4.9 4.9l2.4 2.4M16.7 16.7l2.4 2.4M3 12h3.4M17.6 12H21M4.9 19.1l2.4-2.4M16.7 7.3l2.4-2.4" />
    </>
  ),
  shield: (
    <>
      <path d="M12 2.5l7.5 3.4v5.6c0 4.8-3.2 8-7.5 9.5-4.3-1.5-7.5-4.7-7.5-9.5V5.9L12 2.5z" />
      <path d="M8.7 12l2.3 2.3 4.3-4.6" />
    </>
  ),
  'trending-up': (
    <>
      <polyline points="3 17 9.5 10.5 13.5 14.5 21 7" />
      <polyline points="14.5 7 21 7 21 13.5" />
    </>
  ),
  package: (
    <>
      <path d="M21 16V8a2 2 0 0 0-1-1.7l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.7l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
      <polyline points="3.3 7 12 12 20.7 7" />
      <line x1="12" y1="22" x2="12" y2="12" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <polyline points="12 7 12 12 15.5 15" />
    </>
  ),
  leaf: (
    <>
      <path d="M5 21c0-9.4 6.6-16 16-16 0 9.4-6.6 16-16 16z" />
      <path d="M5 21c3.2-3.2 6.4-6.4 11-11" />
    </>
  ),
  crane: (
    <>
      <path d="M4 20.5h16" />
      <path d="M6.5 20.5V4l12 6" />
      <path d="M18.5 10v5.5" />
      <path d="M18.5 15.5l-2.3 2.3" />
    </>
  ),
};

function FxIcon({ name, size = 22 }) {
  const body = FX_ICONS[name];
  if (!body) return null;
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      {body}
    </svg>
  );
}

const FX_MAP_BOUNDS = { n: 37.5, s: 5.0, w: 67.0, e: 99.0 };
const FX_PORT_COORDS = {
  'chennai port': { lat: 13.0827, lon: 80.2707 },
  'deendayal port': { lat: 23.0225, lon: 70.2208 },
  'kandla port': { lat: 23.0225, lon: 70.2208 },
  'kolkata port': { lat: 22.5726, lon: 88.3639 },
  'paradip port': { lat: 20.2648, lon: 86.6947 },
  'mumbai port': { lat: 18.948, lon: 72.837 },
  'v.o. chidambaranar port': { lat: 8.7642, lon: 78.1348 },
  'cochin port': { lat: 9.9658, lon: 76.2419 },
  'visakhapatnam port': { lat: 17.6868, lon: 83.2185 },
};

function fxMapPin(label) {
  const coords = FX_PORT_COORDS[(label || '').trim().toLowerCase()];
  if (!coords) return null;
  return {
    x: ((coords.lon - FX_MAP_BOUNDS.w) / (FX_MAP_BOUNDS.e - FX_MAP_BOUNDS.w)) * 100,
    y: ((FX_MAP_BOUNDS.n - coords.lat) / (FX_MAP_BOUNDS.n - FX_MAP_BOUNDS.s)) * 100,
  };
}

function FeatureLayout({ product, setLightbox }) {
  const overviewParagraphs = product.overview.split('\n\n').filter(Boolean).slice(0, 2);
  const aboutHighlights = [product.featureCards[0], product.featureCards[3], product.benefitCards[5]].filter(Boolean);
  const heroImg = product.bannerImage || product.cover;
  const [openFaq, setOpenFaq] = useState(null);
  const portsRef = useRef(null);
  const canSlidePorts = product.implementations.length > 4;
  const scrollPorts = (dir) => {
    const el = portsRef.current;
    if (!el) return;
    const card = el.querySelector('.pd-fx-port-card');
    const step = (card?.offsetWidth || 240) + 16;
    el.scrollBy({ left: dir * step, behavior: 'smooth' });
  };
  useAutoScroll(portsRef, canSlidePorts);
  const portCards = canSlidePorts ? [...product.implementations, ...product.implementations] : product.implementations;

  return (
    <>
      <section className="pd-fx-hero" style={{ "--accent": product.accent }}>
        {heroImg && <img src={heroImg} alt="" className="pd-fx-hero__img" />}
        <div className="pd-fx-hero__scrim" />
        <div className="pd-fx-hero__inner">
          <BackLink />
          <h1 className="pd-fx-hero__title">{product.name}</h1>
          {product.tag && <p className="pd-fx-hero__eyebrow">{product.tag}</p>}
          {product.tagline && <p className="pd-fx-hero__sub">{product.tagline}</p>}
          <div className="pd-fx-hero__ctas">
            <a href="#fx-features" className="pd-fx-hero__btn pd-fx-hero__btn--solid">Explore Features</a>
            <a href="#fx-contact" className="pd-fx-hero__btn pd-fx-hero__btn--outline">Contact Us</a>
          </div>
        </div>
      </section>

      <section className="pd-fx-about">
        <div className="pd-fx-about__inner">
          <div className="pd-fx-about__text">
            <p className="pd-eyebrow">About the Product</p>
            <h2 className="pd-heading">Smarter insights for safer navigation.</h2>
            {overviewParagraphs.map((p, i) => <p key={i} className="pd-fx-about__p">{p}</p>)}
          </div>
          {aboutHighlights.length > 0 && (
            <div className="pd-fx-about__panel">
              {aboutHighlights.map((h, i) => (
                <div key={i} className="pd-fx-about__item">
                  <span className="pd-fx-about__icon"><FxIcon name={h.icon} /></span>
                  <div>
                    <p className="pd-fx-about__item-title">{h.title}</p>
                    <p className="pd-fx-about__item-desc">{h.description}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {product.featureCards.length > 0 && (
        <section className="pd-fx-features" id="fx-features">
          <div className="pd-fx-features__inner">
            <p className="pd-eyebrow">Key Features &amp; Capabilities</p>
            <h2 className="pd-heading">Powerful features for port operations.</h2>
            <div className="pd-fx-features__grid">
              {product.featureCards.map((f, i) => (
                <div key={i} className="pd-fx-feature-card">
                  <span className="pd-fx-feature-card__icon"><FxIcon name={f.icon} /></span>
                  <p className="pd-fx-feature-card__title">{f.title}</p>
                  <p className="pd-fx-feature-card__desc">{f.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {product.implementations.length > 0 && (
        <section className="pd-fx-impl">
          <div className="pd-fx-impl__inner">
            <div className="pd-fx-impl__layout">
              <div className="pd-fx-impl__col">
                <p className="pd-eyebrow">Current Implementation &amp; Deployment</p>
                <h2 className="pd-heading">Proven across {product.implementations.length} major ports.</h2>
                <p className="pd-fx-impl__desc">
                  Implemented across {product.implementations.map((p) => p.label).join(', ')}, demonstrating real-world applicability across varied port conditions.
                </p>
              </div>
              <div className="pd-fx-impl__row">
                <div className="pd-fx-impl__ports-wrap">
                  {canSlidePorts && (
                    <button type="button" className="pd-fx-impl__arrow pd-fx-impl__arrow--prev" onClick={() => scrollPorts(-1)} aria-label="Previous ports">
                      <svg viewBox="0 0 24 24" width="16" height="16" fill="none"><path d="M15 18l-6-6 6-6" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                    </button>
                  )}
                  <div className={`pd-fx-impl__ports${canSlidePorts ? ' pd-fx-impl__ports--scroll' : ''}`} ref={portsRef}>
                    {portCards.map((p, i) => (
                      <div key={i} className="pd-fx-port-card">
                        {p.logo && <img src={p.logo} alt="" className="pd-fx-port-card__img" />}
                        <p className="pd-fx-port-card__name">{p.label}</p>
                        <p className="pd-fx-port-card__loc">{p.value}</p>
                      </div>
                    ))}
                  </div>
                  {canSlidePorts && (
                    <button type="button" className="pd-fx-impl__arrow pd-fx-impl__arrow--next" onClick={() => scrollPorts(1)} aria-label="Next ports">
                      <svg viewBox="0 0 24 24" width="16" height="16" fill="none"><path d="M9 6l6 6-6 6" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                    </button>
                  )}
                </div>
                <div className="pd-fx-map">
                  <img src="/assets/india-map.svg" alt="Map of India showing deployment locations" className="pd-fx-map__img" />
                  {product.implementations.map((p, i) => {
                    const pos = fxMapPin(p.label);
                    if (!pos) return null;
                    return (
                      <div key={i} className="pd-fx-map__pin" style={{ left: `${pos.x}%`, top: `${pos.y}%` }}>
                        <svg className="pd-fx-map__pin-icon" viewBox="0 0 24 28" width="14" height="16">
                          <path d="M12 0C6.48 0 2 4.48 2 10c0 7.5 10 18 10 18s10-10.5 10-18c0-5.52-4.48-10-10-10z" fill="currentColor" />
                          <circle cx="12" cy="10" r="4" fill="#fff" />
                        </svg>
                        <span className="pd-fx-map__label">{p.label}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {product.benefitCards.length > 0 && (
        <section className="pd-fx-benefits">
          <div className="pd-fx-benefits__inner">
            <div className="pd-fx-benefits__col">
              <p className="pd-eyebrow">Operational Benefits</p>
              <h2 className="pd-heading" style={{ marginBottom: 20 }}>Driving greater value.</h2>
              <div className="pd-fx-benefits__grid">
                {product.benefitCards.map((b, i) => (
                  <div key={i} className="pd-fx-benefit-item">
                    <span className="pd-fx-benefit-item__icon"><FxIcon name={b.icon} /></span>
                    <div>
                      <p className="pd-fx-benefit-item__title">{b.title}</p>
                      <p className="pd-fx-benefit-item__desc">{b.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="pd-fx-stat-card" style={{ "--accent": product.accent }}>
              <p className="pd-fx-stat-card__num">Real-Time, Every Transit</p>
              <p className="pd-fx-stat-card__desc">
                Continuously forecasts the maximum and minimum permissible under-keel clearance from live
                tide, wave, current and vessel motion data &mdash; giving pilots real-time visibility from
                berth to open water.
              </p>
              <div className="pd-fx-stat-card__footer">
                <p>Developed by</p>
                <p>National Technology Centre for Ports, Waterways and Coasts (NTCPWC)</p>
                <p>Indian Institute of Technology Madras</p>
              </div>
            </div>
          </div>
        </section>
      )}

      <CompactMediaSection photos={product.photos} video={product.video} onSelect={setLightbox} />

      <section className="pd-fx-contact" id="fx-contact">
        <div className="pd-compact-faq__row">
          {product.faqs.length > 0 && (
            <div className="pd-compact-faq__inner">
              <p className="pd-eyebrow">FAQ</p>
              <h2 className="pd-heading" style={{ marginBottom: 16 }}>Frequently asked questions.</h2>
              {product.faqs.map((f, i) => (
                <div key={i} className={`pd-compact-faq__item${openFaq === i ? ' pd-compact-faq__item--open' : ''}`}>
                  <button
                    type="button"
                    className="pd-compact-faq__q"
                    onClick={() => setOpenFaq(openFaq === i ? null : i)}
                  >
                    <span>{f.question}</span>
                    <span className="pd-compact-faq__icon">{openFaq === i ? '−' : '+'}</span>
                  </button>
                  <div className="pd-compact-faq__a-wrap">
                    <p className="pd-compact-faq__a">{f.answer}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
          <div className="pd-compact-cta">
            <p className="pd-eyebrow">Contact</p>
            <h2 className="pd-compact-cta__title">Interested in deploying {product.name} at your port?</h2>
            <p className="pd-compact-cta__sub">Get in touch with our team to discuss your requirements.</p>
            <InquiryForm productName={product.name} productSlug={product.slug} />
          </div>
        </div>
      </section>

      <BackButton />
    </>
  );
}

/* ── Layout map ───────────────────────────────────────────────────────── */

const LAYOUTS = {
  standard: StandardLayout,
  showcase: ShowcaseLayout,
  compact: CompactLayout,
  feature: FeatureLayout,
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
