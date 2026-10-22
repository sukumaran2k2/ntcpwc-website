'use client';

import { useNavigate } from '@/lib/router';
import { useState } from "react";
import SmartLink from '@/components/SmartLink';

export default function FacilityDetail({ facility }) {
  const navigate = useNavigate();
  const [lightbox, setLightbox] = useState(null);

  if (!facility) {
    return (
      <div className="fac-detail-404">
        <p>Facility not found.</p>
        <SmartLink href="/facilities">← Back to Facilities</SmartLink>
      </div>
    );
  }

  return (
    <div className="fac-detail">
      {/* HERO */}
      <section
        className="fac-detail__hero"
        style={{ "--accent": facility.accent }}
      >
        <div className="fac-detail__hero-img-wrap">
          <img
            src={facility.photos[0]?.src}
            alt={facility.name}
            className="fac-detail__hero-img"
          />
          <div className="fac-detail__hero-scrim" />
        </div>
        <div className="fac-detail__hero-content">
          <SmartLink href="/facilities" className="fac-detail__back">
            <svg viewBox="0 0 20 20" fill="currentColor" width="14" height="14">
              <path
                fillRule="evenodd"
                d="M17 10a.75.75 0 01-.75.75H5.612l4.158 3.96a.75.75 0 11-1.04 1.08l-5.5-5.25a.75.75 0 010-1.08l5.5-5.25a.75.75 0 111.04 1.08L5.612 9.25H16.25A.75.75 0 0117 10z"
                clipRule="evenodd"
              />
            </svg>
            All Facilities
          </SmartLink>
          <span className="fac-detail__tag" style={{ color: facility.accent }}>
            {facility.tag}
          </span>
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
              <p key={i} className="fac-detail__para">
                {para}
              </p>
            ))}
          </div>
        </div>
      </section>

      {/* SPECS */}
      <section className="fac-detail__specs">
        <div className="fac-detail__specs-inner">
          <p className="fd-eyebrow">Specifications</p>
          <div className="specs-grid">
            {facility.specs.map((s, i) => (
              <div key={i} className="spec-row">
                <span className="spec-row__label">{s.label}</span>
                <span className="spec-row__value">{s.value}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* PHOTO GALLERY */}
      <section className="fac-detail__gallery">
        <div className="fac-detail__gallery-inner">
          <p className="fd-eyebrow">Gallery</p>
          <h2 className="fd-heading">Photos.</h2>
          <div className="fac-photo-grid">
            {facility.photos.map((p, i) => (
              <div key={i} className="fac-photo" onClick={() => setLightbox(i)}>
                <img src={p.src} alt={p.caption} className="fac-photo__img" />
                <div className="fac-photo__overlay">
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
      {facility.video && (
        <section className="fac-detail__video">
          <div className="fac-detail__video-inner">
            <p className="fd-eyebrow">Video</p>
            <h2 className="fd-heading">See it in action.</h2>
            <div className="fac-video-wrap">
              <iframe
                src={facility.video}
                title={facility.name}
                allowFullScreen
                frameBorder="0"
              />
            </div>
          </div>
        </section>
      )}

      {/* RESEARCH */}
      <section className="fac-detail__research">
        <div className="fac-detail__research-inner">
          <div className="fac-detail__research-left">
            <p className="fd-eyebrow fd-eyebrow--light">Research</p>
            <h2 className="fd-heading fd-heading--light">
              What we study
              <br />
              here.
            </h2>
          </div>
          <ul className="research-list">
            {facility.research.map((r, i) => (
              <li key={i} className="research-item">
                <span className="research-item__n">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="research-item__text">{r}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* BACK LINK */}
      <section className="fac-detail__footer">
        <div className="fac-detail__footer-inner">
          <SmartLink href="/facilities" className="fac-back-btn">
            <svg viewBox="0 0 20 20" fill="currentColor" width="14" height="14">
              <path
                fillRule="evenodd"
                d="M17 10a.75.75 0 01-.75.75H5.612l4.158 3.96a.75.75 0 11-1.04 1.08l-5.5-5.25a.75.75 0 010-1.08l5.5-5.25a.75.75 0 111.04 1.08L5.612 9.25H16.25A.75.75 0 0117 10z"
                clipRule="evenodd"
              />
            </svg>
            Back to all facilities
          </SmartLink>
        </div>
      </section>

      {/* LIGHTBOX */}
      {lightbox !== null && (
        <div className="fac-lightbox" onClick={() => setLightbox(null)}>
          <div
            className="fac-lightbox__inner"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="fac-lightbox__close"
              onClick={() => setLightbox(null)}
            >
              ×
            </button>
            <img
              src={facility.photos[lightbox].src}
              alt={facility.photos[lightbox].caption}
              className="fac-lightbox__img"
            />
            <p className="fac-lightbox__cap">
              {facility.photos[lightbox].caption}
            </p>
            <div className="fac-lightbox__nav">
              <button
                onClick={() =>
                  setLightbox(
                    (lightbox - 1 + facility.photos.length) %
                      facility.photos.length,
                  )
                }
              >
                ←
              </button>
              <span>
                {lightbox + 1} / {facility.photos.length}
              </span>
              <button
                onClick={() =>
                  setLightbox((lightbox + 1) % facility.photos.length)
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
