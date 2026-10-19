'use client';

import { useState } from "react";

export default function ProductDetail({ product }) {
  const [lightbox, setLightbox] = useState(null);
  if (!product) {
    return (
      <div className="pd-404">
        <p>Product not found.</p>
        <a href="/products">← Back to Products</a>
      </div>
    );
  }

  return (
    <div className="pd-page">
      {/* HERO */}
      <section className="pd-hero" style={{ "--accent": product.accent }}>
        <div className="pd-hero__img-wrap">
          <img
            src={product.photos[0]?.src}
            alt={product.name}
            className="pd-hero__img"
          />
          <div className="pd-hero__scrim" />
        </div>

        <div className="pd-hero__content">
          <a href="/products" className="pd-back">
            <svg viewBox="0 0 20 20" fill="currentColor" width="14" height="14">
              <path
                fillRule="evenodd"
                d="M17 10a.75.75 0 01-.75.75H5.612l4.158 3.96a.75.75 0 11-1.04 1.08l-5.5-5.25a.75.75 0 010-1.08l5.5-5.25a.75.75 0 111.04 1.08L5.612 9.25H16.25A.75.75 0 0117 10z"
                clipRule="evenodd"
              />
            </svg>
            All Products
          </a>
          <span className="pd-tag" style={{ color: product.accent }}>
            {product.tag}
          </span>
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
              <p key={i} className="pd-para">
                {para}
              </p>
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
                <span
                  className="pd-feat-item__n"
                  style={{ color: product.accent }}
                >
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="pd-feat-item__text">{f}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* GALLERY */}
      <section className="pd-gallery">
        <div className="pd-gallery__inner">
          <p className="pd-eyebrow">Gallery</p>
          <h2 className="pd-heading">Photos.</h2>
          <div className="pd-photo-grid">
            {product.photos.map((p, i) => (
              <div key={i} className="pd-photo" onClick={() => setLightbox(i)}>
                <img src={p.src} alt={p.caption} className="pd-photo__img" />
                <div className="pd-photo__overlay">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    width="20"
                    height="20"
                  >
                    <path
                      d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"
                      strokeLinecap="round"
                    />
                  </svg>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* VIDEO */}
      {product.video && product.video.length > 0 && (
        <section className="pd-video">
          <div className="pd-video__inner">
            <p className="pd-eyebrow">Video</p>
            <h2 className="pd-heading">See it in action.</h2>

            <div className="pd-video-grid">
              {product.video.map((v, i) => (
                <div key={i} className="pd-video-item">
                  <video className="pd-video-player" controls src={v.src} />
                  <p className="pd-video-caption">{v.caption}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* BACK */}
      <section className="pd-footer">
        <div className="pd-footer__inner">
          <a href="/products" className="pd-back-btn">
            <svg viewBox="0 0 20 20" fill="currentColor" width="14" height="14">
              <path
                fillRule="evenodd"
                d="M17 10a.75.75 0 01-.75.75H5.612l4.158 3.96a.75.75 0 11-1.04 1.08l-5.5-5.25a.75.75 0 010-1.08l5.5-5.25a.75.75 0 111.04 1.08L5.612 9.25H16.25A.75.75 0 0117 10z"
                clipRule="evenodd"
              />
            </svg>
            Back to all products
          </a>
        </div>
      </section>

      {/* LIGHTBOX */}
      {lightbox !== null && (
        <div className="pd-lightbox" onClick={() => setLightbox(null)}>
          <div
            className="pd-lightbox__inner"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="pd-lightbox__close"
              onClick={() => setLightbox(null)}
            >
              ×
            </button>
            <img
              src={product.photos[lightbox].src}
              alt={product.photos[lightbox].caption}
              className="pd-lightbox__img"
            />
            <p className="pd-lightbox__cap">
              {product.photos[lightbox].caption}
            </p>
            <div className="pd-lightbox__nav">
              <button
                onClick={() =>
                  setLightbox(
                    (lightbox - 1 + product.photos.length) %
                      product.photos.length,
                  )
                }
              >
                ←
              </button>
              <span>
                {lightbox + 1} / {product.photos.length}
              </span>
              <button
                onClick={() =>
                  setLightbox((lightbox + 1) % product.photos.length)
                }
              >
                →
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
