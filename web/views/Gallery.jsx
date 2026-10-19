'use client';

import { useState, useEffect, useCallback, useRef } from "react";

/* ── GALLERY DATA — replace image paths with real ones ── */
// The filters offered before the CMS, plus any category/year that now has events.
const categoriesOf = (items) => ['All', ...new Set(['Inauguration', 'Visit', 'Event', ...items.map((e) => e.category)])];
const yearsOf = (items) => ['All', ...[...new Set(['2026', '2025', '2024', ...items.map((e) => e.date.slice(0, 4))])].sort().reverse()];

/* colour per category */
const catColor = {
  Inauguration: "#e8f0fe",
  "Open House": "#fce8e6",
  Visit: "#e6f4ea",
  Award: "#fef7e0",
  Launch: "#f3e8fd",
  Event: "#e8f4fd",
};
const catText = {
  Inauguration: "#1a3762",
  "Open House": "#8b1a1a",
  Visit: "#1e6b3c",
  Award: "#7d5c00",
  Launch: "#5b189b",
  Event: "#0a5a8a",
};

function formatDate(iso) {
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

/* Placeholder SVG for missing images */
const placeholderGradients = [
  ["#c9d9f0", "#a8c4e8"],
  ["#b8d4f0", "#8fbce0"],
  ["#d4e8f4", "#a8d0ea"],
  ["#c4d8ec", "#98c0e0"],
  ["#dce8f4", "#b4cce4"],
  ["#cce0f0", "#a0cae4"],
];

function PhotoPlaceholder({ index, caption }) {
  const [a, b] = placeholderGradients[index % placeholderGradients.length];
  return (
    <div
      className="gal-photo-placeholder"
      style={{ background: `linear-gradient(135deg, ${a} 0%, ${b} 100%)` }}
    >
      <svg
        viewBox="0 0 80 60"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        width="48"
        height="36"
      >
        <rect width="80" height="60" rx="4" fill="rgba(26,55,98,0.06)" />
        <path
          d="M10 48 L28 28 L40 40 L55 22 L72 48 Z"
          fill="rgba(26,55,98,0.12)"
        />
        <circle cx="60" cy="18" r="7" fill="rgba(26,55,98,0.1)" />
      </svg>
      {caption && (
        <span className="gal-photo-placeholder__caption">{caption}</span>
      )}
    </div>
  );
}

/* ── LIGHTBOX ── */
function Lightbox({ event, startIndex, onClose }) {
  const [current, setCurrent] = useState(startIndex);
  const photos = event.photos;

  const prev = useCallback(
    () => setCurrent((c) => (c - 1 + photos.length) % photos.length),
    [photos.length],
  );
  const next = useCallback(
    () => setCurrent((c) => (c + 1) % photos.length),
    [photos.length],
  );

  useEffect(() => {
    const handler = (e) => {
      if (e.key === "ArrowLeft") prev();
      if (e.key === "ArrowRight") next();
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handler);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", handler);
      document.body.style.overflow = "";
    };
  }, [prev, next, onClose]);

  const photo = photos[current];

  return (
    <div className="lightbox" onClick={onClose}>
      <div className="lightbox__inner" onClick={(e) => e.stopPropagation()}>
        {/* HEADER */}
        <div className="lightbox__header">
          <div>
            <p className="lightbox__event-title">{event.title}</p>
            <p className="lightbox__counter">
              {current + 1} / {photos.length}
            </p>
          </div>
          <button
            className="lightbox__close"
            onClick={onClose}
            aria-label="Close"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              width="20"
              height="20"
            >
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* IMAGE */}
        <div className="lightbox__stage">
          <button
            className="lightbox__arrow lightbox__arrow--prev"
            onClick={prev}
            aria-label="Previous"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              width="20"
              height="20"
            >
              <path d="M15 18l-6-6 6-6" />
            </svg>
          </button>

          <div className="lightbox__img-wrap">
            {photo.src ? (
              <img
                src={photo.src}
                alt={photo.caption}
                className="lightbox__img"
              />
            ) : (
              <PhotoPlaceholder index={current} caption="" />
            )}
          </div>

          <button
            className="lightbox__arrow lightbox__arrow--next"
            onClick={next}
            aria-label="Next"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              width="20"
              height="20"
            >
              <path d="M9 18l6-6-6-6" />
            </svg>
          </button>
        </div>

        {/* CAPTION */}
        {photo.caption && (
          <div className="lightbox__caption">{photo.caption}</div>
        )}

        {/* THUMBNAILS */}
        <div className="lightbox__thumbs">
          {photos.map((p, i) => (
            <button
              key={p.id}
              className={`lightbox__thumb ${i === current ? "lightbox__thumb--active" : ""}`}
              onClick={() => setCurrent(i)}
            >
              {p.src ? (
                <img src={p.src} alt={`Photo ${i + 1}`} />
              ) : (
                <PhotoPlaceholder index={i} caption="" />
              )}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ── EVENT CARD (classic layout) ── */
function EventCard({ event, onOpen }) {
  const [hovered, setHovered] = useState(false);
  const bg = catColor[event.category] || "#e8f0fe";
  const text = catText[event.category] || "#1a3762";

  return (
    <div
      className={`gal-card ${hovered ? "gal-card--hovered" : ""}`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* COVER */}
      <div className="gal-card__cover" onClick={() => onOpen(event, 0)}>
        {event.cover ? (
          <img
            src={event.cover}
            alt={event.title}
            className="gal-card__cover-img"
          />
        ) : (
          <PhotoPlaceholder index={event.id} caption="" />
        )}
        <div className="gal-card__overlay">
          <span className="gal-card__view-btn">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              width="16"
              height="16"
            >
              <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />
            </svg>
            View all {event.photos.length} photos
          </span>
        </div>
      </div>

      {/* PHOTO STRIP */}
      <div className="gal-card__strip">
        {event.photos.slice(0, 4).map((p, i) => (
          <button
            key={p.id}
            className="gal-card__thumb"
            onClick={() => onOpen(event, i)}
          >
            {p.src ? (
              <img src={p.src} alt={`Photo ${i + 1}`} />
            ) : (
              <PhotoPlaceholder index={i} caption="" />
            )}
            {i === 3 && event.photos.length > 4 && (
              <div className="gal-card__more-overlay">
                +{event.photos.length - 4}
              </div>
            )}
          </button>
        ))}
      </div>

      {/* INFO */}
      <div className="gal-card__info">
        <div className="gal-card__meta">
          <span
            className="gal-card__tag"
            style={{ background: bg, color: text }}
          >
            {event.category}
          </span>
          <span className="gal-card__date">
            <svg viewBox="0 0 16 16" fill="currentColor" width="11" height="11">
              <path d="M5 .5a.5.5 0 01.5.5v1h5V1a.5.5 0 011 0v1h1a2 2 0 012 2v10a2 2 0 01-2 2H3a2 2 0 01-2-2V4a2 2 0 012-2h1V1A.5.5 0 015 .5zM3 4a1 1 0 00-1 1v9a1 1 0 001 1h10a1 1 0 001-1V5a1 1 0 00-1-1H3z" />
            </svg>
            {formatDate(event.date)}
          </span>
          <span className="gal-card__count">
            <svg viewBox="0 0 16 16" fill="currentColor" width="11" height="11">
              <path d="M4.502 9a1.5 1.5 0 100-3 1.5 1.5 0 000 3z" />
              <path d="M14.002 13a2 2 0 01-2 2h-10a2 2 0 01-2-2V5A2 2 0 012 3a2 2 0 012-2h6c.98 0 1.692.355 2.224.99l3.647 4.322A2 2 0 0114 7.8v5.2zm-2 1a1 1 0 001-1V8h-2a2 2 0 01-2-2V3.5l-.026-.02-.966 3.783a.5.5 0 01-.574.343l-3.467-.87.026.02L4.5 10.5l1.47.735a.5.5 0 01.286.52l-.377 3.748 2.433-1.419a.5.5 0 01.574.044l2.501 2.5.125-.648A1 1 0 0112 13z" />
            </svg>
            {event.photos.length} photos
          </span>
        </div>
        <h3 className="gal-card__title">{event.title}</h3>
      </div>
    </div>
  );
}

/* ── EVENT TILE (full-width mosaic layout) ── */
// Repeating size pattern so neighbouring tiles differ; the grid packs them densely.
const TILE_SHAPES = ["feature", "standard", "tall", "standard", "wide", "standard", "standard", "tall", "standard", "wide"];

// Reveals the tile once it scrolls into view (after the site preloader has lifted).
function useRevealOnScroll() {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let observer;
    const timer = setTimeout(() => {
      observer = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.disconnect();
          }
        },
        { rootMargin: "0px 0px -8% 0px" },
      );
      observer.observe(el);
    }, document.getElementById("preloader") ? 1600 : 0);
    return () => {
      clearTimeout(timer);
      observer?.disconnect();
    };
  }, []);
  return [ref, visible];
}

function EventTile({ event, index, onOpen }) {
  const [ref, visible] = useRevealOnScroll();
  const shape = TILE_SHAPES[index % TILE_SHAPES.length];
  const tagBg = catColor[event.category] || "#e8f0fe";
  const tagText = catText[event.category] || "#1a3762";
  const peek = shape === "feature" || shape === "wide" ? event.photos.slice(1, 4) : [];

  return (
    <article
      ref={ref}
      className={`gal-tile gal-tile--${shape}${visible ? " is-visible" : ""}`}
      style={{ "--i": index % 6, "--tile-accent": tagText }}
    >
      <div className="gal-tile__media">
        {event.cover ? (
          <img
            src={event.cover}
            alt={event.title}
            className="gal-tile__img"
            loading={index < 6 ? undefined : "lazy"}
          />
        ) : (
          <PhotoPlaceholder index={event.id} caption="" />
        )}
      </div>
      <div className="gal-tile__shade" />

      <button
        type="button"
        className="gal-tile__hit"
        aria-label={`Open photos: ${event.title}`}
        onClick={() => onOpen(event, 0)}
      />

      <div className="gal-tile__top">
        <span className="gal-tile__tag" style={{ background: tagBg, color: tagText }}>
          {event.category}
        </span>
        <span className="gal-tile__count">
          <svg viewBox="0 0 16 16" fill="currentColor" width="12" height="12">
            <path d="M4.502 9a1.5 1.5 0 100-3 1.5 1.5 0 000 3z" />
            <path d="M14.002 13a2 2 0 01-2 2h-10a2 2 0 01-2-2V5A2 2 0 012 3a2 2 0 012-2h6c.98 0 1.692.355 2.224.99l3.647 4.322A2 2 0 0114 7.8v5.2zm-2 1a1 1 0 001-1V8h-2a2 2 0 01-2-2V3.5l-.026-.02-.966 3.783a.5.5 0 01-.574.343l-3.467-.87.026.02L4.5 10.5l1.47.735a.5.5 0 01.286.52l-.377 3.748 2.433-1.419a.5.5 0 01.574.044l2.501 2.5.125-.648A1 1 0 0112 13z" />
          </svg>
          {event.photos.length}
        </span>
      </div>

      <div className="gal-tile__body">
        <span className="gal-tile__date">{formatDate(event.date)}</span>
        <h3 className="gal-tile__title">{event.title}</h3>
        <span className="gal-tile__cta">
          View {event.photos.length} photos
          <svg viewBox="0 0 20 20" fill="currentColor" width="14" height="14">
            <path fillRule="evenodd" d="M3 10a.75.75 0 01.75-.75h10.638L10.23 5.29a.75.75 0 111.04-1.08l5.5 5.25a.75.75 0 010 1.08l-5.5 5.25a.75.75 0 11-1.04-1.08l4.158-3.96H3.75A.75.75 0 013 10z" clipRule="evenodd" />
          </svg>
        </span>
      </div>

      {peek.length > 0 && (
        <div className="gal-tile__peek">
          {peek.map((p, i) => (
            <button
              key={p.id}
              type="button"
              className="gal-tile__peek-thumb"
              style={{ "--d": i }}
              aria-label={`Open photo ${i + 2} of ${event.title}`}
              onClick={() => onOpen(event, i + 1)}
            >
              {p.src ? <img src={p.src} alt="" /> : <PhotoPlaceholder index={i + 1} caption="" />}
            </button>
          ))}
        </div>
      )}
    </article>
  );
}

/* ── MARITIME ANIMATED CANVAS ── */
function GalleryHeroCanvas() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    let animId,
      W,
      H,
      t = 0;

    /* ── ship state ── */
    const ship = { x: -120, y: 0, speed: 0.4 };

    /* ── buoys / nav markers ── */
    const buoys = [];

    function resize() {
      W = canvas.width = canvas.offsetWidth;
      H = canvas.height = canvas.offsetHeight;
      ship.y = H * 0.62;
      buoys.length = 0;
      for (let i = 0; i < 5; i++) {
        buoys.push({
          x: (W / 5) * i + W / 10,
          baseY: H * 0.58 + Math.random() * 30,
          phase: Math.random() * Math.PI * 2,
          size: 4 + Math.random() * 3,
        });
      }
    }

    /* draw a simple ship silhouette */
    function drawShip(x, y) {
      ctx.save();
      ctx.translate(x, y);
      const a = 0.28;
      const c = `rgba(93,160,203,${a})`;
      const cd = `rgba(70,120,170,${a})`;

      // ── HULL — pointed bow on RIGHT, stern on LEFT ──
      ctx.beginPath();
      ctx.moveTo(-95, 2);
      ctx.lineTo(-95, 16);
      ctx.lineTo(75, 16);
      ctx.lineTo(90, 8);
      ctx.lineTo(90, 2);
      ctx.closePath();
      ctx.fillStyle = cd;
      ctx.fill();

      // hull waterline stripe
      ctx.fillStyle = `rgba(93,160,203,${a * 0.5})`;
      ctx.fillRect(-95, 2, 185, 4);

      // ── SUPERSTRUCTURE — at the BACK (left/stern) ──
      ctx.fillStyle = c;
      ctx.fillRect(-88, -24, 30, 26);
      // bridge windows
      ctx.fillStyle = `rgba(180,220,255,${a * 1.3})`;
      for (let i = 0; i < 3; i++) {
        ctx.fillRect(-85 + i * 9, -18, 6, 5);
      }
      // bridge top deck
      ctx.fillStyle = cd;
      ctx.fillRect(-86, -30, 26, 7);

      // ── MAST — on bridge ──
      ctx.beginPath();
      ctx.moveTo(-75, -30);
      ctx.lineTo(-75, -54);
      ctx.strokeStyle = `rgba(93,160,203,${a * 1.2})`;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      // antenna arm
      ctx.beginPath();
      ctx.moveTo(-75, -54);
      ctx.lineTo(-63, -50);
      ctx.strokeStyle = `rgba(93,160,203,${a * 0.7})`;
      ctx.lineWidth = 1;
      ctx.stroke();

      // ── INDIAN FLAG — on mast top ──

      // ── CONTAINERS — middle to front (right side) ──
      const containerColors = [
        `rgba(93,160,203,${a})`,
        `rgba(70,140,190,${a * 1.1})`,
        `rgba(50,110,160,${a * 0.9})`,
      ];
      const stacks = [
        { x: -42, w: 38 },
        { x: 3, w: 38 },
        { x: 48, w: 38 },
      ];
      stacks.forEach((s, si) => {
        for (let row = 0; row < 2; row++) {
          for (let col = 0; col < 2; col++) {
            const cx2 = s.x + col * 19;
            const cy2 = -6 - row * 11;
            ctx.fillStyle = containerColors[(si + row + col) % 3];
            ctx.fillRect(cx2, cy2, 18, 10);
            ctx.strokeStyle = `rgba(20,60,100,${a * 0.5})`;
            ctx.lineWidth = 0.5;
            ctx.strokeRect(cx2, cy2, 18, 10);
          }
        }
      });

      // ── CRANE — mid ship ──
      ctx.beginPath();
      ctx.moveTo(-10, 2);
      ctx.lineTo(-10, -28);
      ctx.lineTo(10, -28);
      ctx.strokeStyle = `rgba(93,160,203,${a * 0.7})`;
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // ── WAKE — behind stern (RIGHT side since ship moves right) ──
      for (let i = 1; i <= 4; i++) {
        ctx.beginPath();
        ctx.moveTo(-95 - i * 14, i * 2.5);
        ctx.lineTo(-95 - i * 14, i * 2.5 + 7);
        ctx.strokeStyle = `rgba(93,160,203,${a * (1 - i * 0.2)})`;
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      ctx.restore();
    }

    /* draw wave layer */
    function drawWaves(offset, alpha, amplitude, yBase, freq) {
      ctx.beginPath();
      ctx.moveTo(0, H);
      for (let x = 0; x <= W; x += 4) {
        const y =
          yBase +
          Math.sin(x * freq + offset) * amplitude +
          Math.sin(x * freq * 0.5 + offset * 0.7) * amplitude * 0.5;
        x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.lineTo(W, H);
      ctx.lineTo(0, H);
      ctx.closePath();
      ctx.fillStyle = `rgba(93,160,203,${alpha})`;
      ctx.fill();
    }

    /* draw buoy */
    function drawBuoy(bx, by, size) {
      ctx.beginPath();
      ctx.arc(bx, by, size, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(246,183,85,0.45)";
      ctx.fill();
      // pole
      ctx.beginPath();
      ctx.moveTo(bx, by - size);
      ctx.lineTo(bx, by - size - 10);
      ctx.strokeStyle = "rgba(246,183,85,0.35)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      // light pulse
      ctx.beginPath();
      ctx.arc(bx, by - size - 10, 2.5, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(246,183,85,${0.3 + Math.sin(t * 0.06) * 0.3})`;
      ctx.fill();
    }

    /* draw radar sweep circle */
    function drawRadar() {
      const cx = W * 0.88,
        cy = H * 0.25,
        r = 38;
      // outer ring
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(93,160,203,0.12)";
      ctx.lineWidth = 1;
      ctx.stroke();
      // inner rings
      [0.6, 0.3].forEach((f) => {
        ctx.beginPath();
        ctx.arc(cx, cy, r * f, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(93,160,203,0.08)";
        ctx.stroke();
      });
      // crosshairs
      ctx.strokeStyle = "rgba(93,160,203,0.1)";
      ctx.beginPath();
      ctx.moveTo(cx - r, cy);
      ctx.lineTo(cx + r, cy);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx, cy - r);
      ctx.lineTo(cx, cy + r);
      ctx.stroke();
      // sweep
      const angle = (t * 0.025) % (Math.PI * 2);
      const grad = ctx.createConicalGradient ? null : null;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angle);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, r, 0, Math.PI * 0.4);
      ctx.closePath();
      ctx.fillStyle = "rgba(93,160,203,0.12)";
      ctx.fill();
      // sweep line
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(r, 0);
      ctx.strokeStyle = "rgba(93,160,203,0.5)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
      // blip dot
      ctx.beginPath();
      ctx.arc(cx + 14, cy - 10, 2, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(93,160,203,${0.4 + Math.sin(t * 0.08) * 0.4})`;
      ctx.fill();
    }

    function draw() {
      t++;
      ctx.clearRect(0, 0, W, H);

      // back wave
      drawWaves(t * 0.012, 0.06, 18, H * 0.72, 0.008);
      // mid wave
      drawWaves(t * 0.018 + 1, 0.08, 13, H * 0.68, 0.011);
      // front wave
      drawWaves(t * 0.022 + 2, 0.1, 9, H * 0.65, 0.014);

      // buoys bob on waves
      for (const b of buoys) {
        const by = b.baseY + Math.sin(t * 0.022 + b.phase) * 5;
        drawBuoy(b.x, by, b.size);
      }

      // ship sails left to right
      ship.x += ship.speed;
      if (ship.x > W + 140) ship.x = -140;
      const shipBob = Math.sin(t * 0.02) * 3;
      drawShip(ship.x, ship.y + shipBob);

      // radar in top-right
      drawRadar();

      // horizon line
      ctx.beginPath();
      ctx.moveTo(0, H * 0.63);
      ctx.lineTo(W, H * 0.63);
      ctx.strokeStyle = "rgba(93,160,203,0.08)";
      ctx.lineWidth = 1;
      ctx.stroke();

      animId = requestAnimationFrame(draw);
    }

    resize();
    draw();

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    return () => {
      cancelAnimationFrame(animId);
      ro.disconnect();
    };
  }, []);

  return <canvas ref={canvasRef} className="gal-hero__canvas" />;
}

/* ── MAIN PAGE ── */
const LAYOUTS = [
  {
    id: "mosaic",
    label: "New",
    icon: (
      <svg viewBox="0 0 16 16" fill="currentColor" width="13" height="13" aria-hidden="true">
        <rect x="1" y="1" width="8" height="8" rx="1.5" />
        <rect x="10" y="1" width="5" height="5" rx="1.2" />
        <rect x="10" y="7" width="5" height="8" rx="1.2" />
        <rect x="1" y="10" width="8" height="5" rx="1.2" />
      </svg>
    ),
  },
  {
    id: "classic",
    label: "Classic",
    icon: (
      <svg viewBox="0 0 16 16" fill="currentColor" width="13" height="13" aria-hidden="true">
        <path d="M1 3.5A1.5 1.5 0 012.5 2h3A1.5 1.5 0 017 3.5v9A1.5 1.5 0 015.5 14h-3A1.5 1.5 0 011 12.5v-9zm8 0A1.5 1.5 0 0110.5 2h3A1.5 1.5 0 0115 3.5v9a1.5 1.5 0 01-1.5 1.5h-3A1.5 1.5 0 019 12.5v-9z" />
      </svg>
    ),
  },
];

// layout: the layout shown first ("mosaic" | "classic", set in Strapi → Gallery Page); visitors can switch.
export default function Gallery({ events, layout = "mosaic" }) {
  const [activeLayout, setActiveLayout] = useState(layout);
  const classic = activeLayout === "classic";
  const CATEGORIES = categoriesOf(events);
  const YEARS = yearsOf(events);
  const [activeCategory, setActiveCategory] = useState("All");
  const [activeYear, setActiveYear] = useState("All");
  const [search, setSearch] = useState("");
  const [lightbox, setLightbox] = useState(null); // { event, index }
  const [view, setView] = useState("grid"); // 'grid' | 'list'
  // Tiles only start hidden once JS runs, so the server-rendered page is never blank.
  const [animate, setAnimate] = useState(false);
  useEffect(() => setAnimate(true), []);

  const filtered = events.filter((e) => {
    const matchCat = activeCategory === "All" || e.category === activeCategory;
    const matchYear = activeYear === "All" || e.date.startsWith(activeYear);
    const matchSearch =
      search === "" || e.title.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchYear && matchSearch;
  });

  const totalPhotos = filtered.reduce((sum, e) => sum + e.photos.length, 0);

  return (
    <div className="gal-page">
      {/* ── HERO ── */}
      <section className="gal-hero">
        {/* Live animated canvas background */}
        <GalleryHeroCanvas />
        <div className="gal-hero__inner">
          <div className="gal-hero__left">
            <p className="gal-hero__eyebrow">Visual Archive</p>
            <h1 className="gal-hero__heading">Gallery</h1>
          </div>
          <div className="gal-hero__right">
            <p className="gal-hero__sub">
              Events, inaugurations, visits and milestones — captured from
              NTCPWC's journey in maritime innovation.
            </p>
            <p className="gal-hero__count">
              {events.length} events ·{" "}
              {events.reduce((s, e) => s + e.photos.length, 0)} photographs
            </p>
          </div>
        </div>
      </section>

      {/* ── FILTER BAR ── */}
      <section className="gal-filterbar">
        <div className="gal-filterbar__inner">
          {/* CATEGORY TABS */}
          <div className="gal-tabs">
            {CATEGORIES.map((c) => (
              <button
                key={c}
                className={`gal-tab ${activeCategory === c ? "gal-tab--active" : ""}`}
                onClick={() => setActiveCategory(c)}
              >
                {c}
                <span className="gal-tab__n">
                  {c === "All"
                    ? events.length
                    : events.filter((e) => e.category === c).length}
                </span>
              </button>
            ))}
          </div>

          <div className="gal-filterbar__right">
            {/* YEAR */}
            <div className="gal-years">
              {YEARS.map((y) => (
                <button
                  key={y}
                  className={`gal-year ${activeYear === y ? "gal-year--active" : ""}`}
                  onClick={() => setActiveYear(y)}
                >
                  {y}
                </button>
              ))}
            </div>

            {/* SEARCH */}
            <div className="gal-search">
              <svg
                viewBox="0 0 20 20"
                fill="currentColor"
                width="14"
                height="14"
                className="gal-search__icon"
              >
                <path
                  fillRule="evenodd"
                  d="M9 3.5a5.5 5.5 0 100 11 5.5 5.5 0 000-11zM2 9a7 7 0 1112.452 4.391l3.328 3.329a.75.75 0 11-1.06 1.06l-3.329-3.328A7 7 0 012 9z"
                  clipRule="evenodd"
                />
              </svg>
              <input
                type="text"
                placeholder="Search events…"
                className="gal-search__input"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              {search && (
                <button
                  className="gal-search__clear"
                  onClick={() => setSearch("")}
                >
                  ×
                </button>
              )}
            </div>

            {/* LAYOUT TOGGLE — new mosaic or classic cards */}
            <div className="gal-layout-toggle" role="group" aria-label="Gallery layout">
              {LAYOUTS.map((l) => (
                <button
                  key={l.id}
                  type="button"
                  className={`gal-layout-btn ${activeLayout === l.id ? "gal-layout-btn--active" : ""}`}
                  aria-pressed={activeLayout === l.id}
                  onClick={() => setActiveLayout(l.id)}
                >
                  {l.icon}
                  {l.label}
                </button>
              ))}
            </div>

            {/* VIEW TOGGLE */}
            <div className="gal-view-toggle">
              <button
                className={`gal-view-btn ${view === "grid" ? "gal-view-btn--active" : ""}`}
                onClick={() => setView("grid")}
                aria-label="Grid view"
              >
                <svg
                  viewBox="0 0 16 16"
                  fill="currentColor"
                  width="14"
                  height="14"
                >
                  <path d="M1 2a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 01-1 1H2a1 1 0 01-1-1V2zm5 0a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 01-1 1H7a1 1 0 01-1-1V2zm5 0a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 01-1 1h-2a1 1 0 01-1-1V2zM1 7a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 01-1 1H2a1 1 0 01-1-1V7zm5 0a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 01-1 1H7a1 1 0 01-1-1V7zm5 0a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 01-1 1h-2a1 1 0 01-1-1V7zM1 12a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 01-1 1H2a1 1 0 01-1-1v-2zm5 0a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 01-1 1H7a1 1 0 01-1-1v-2zm5 0a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 01-1 1h-2a1 1 0 01-1-1v-2z" />
                </svg>
              </button>
              <button
                className={`gal-view-btn ${view === "list" ? "gal-view-btn--active" : ""}`}
                onClick={() => setView("list")}
                aria-label="List view"
              >
                <svg
                  viewBox="0 0 16 16"
                  fill="currentColor"
                  width="14"
                  height="14"
                >
                  <path
                    fillRule="evenodd"
                    d="M2.5 12a.5.5 0 01.5-.5h10a.5.5 0 010 1H3a.5.5 0 01-.5-.5zm0-4a.5.5 0 01.5-.5h10a.5.5 0 010 1H3a.5.5 0 01-.5-.5zm0-4a.5.5 0 01.5-.5h10a.5.5 0 010 1H3a.5.5 0 01-.5-.5z"
                  />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ── RESULTS INFO ── */}
      <div className="gal-results-bar">
        <div className="gal-results-inner">
          <p className="gal-results-text">
            Showing <strong>{filtered.length}</strong> events ·{" "}
            <strong>{totalPhotos}</strong> photos
            {activeCategory !== "All" && ` · ${activeCategory}`}
            {activeYear !== "All" && ` · ${activeYear}`}
          </p>
          {(activeCategory !== "All" || activeYear !== "All" || search) && (
            <button
              className="gal-clear"
              onClick={() => {
                setActiveCategory("All");
                setActiveYear("All");
                setSearch("");
              }}
            >
              Clear filters
            </button>
          )}
        </div>
      </div>

      {/* ── GRID ── */}
      <section className={`gal-content gal-layout--${classic ? "classic" : "mosaic"}`}>
        <div className="gal-content-inner">
          {filtered.length === 0 ? (
            <div className="gal-empty">
              <svg viewBox="0 0 48 48" fill="none" width="48" height="48">
                <circle
                  cx="24"
                  cy="24"
                  r="20"
                  stroke="#d1d5db"
                  strokeWidth="2"
                />
                <path
                  d="M16 24h16"
                  stroke="#d1d5db"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
              <p>No events found. Try adjusting your filters.</p>
            </div>
          ) : (
            <div
              key={`${activeLayout}-${view}-${activeCategory}-${activeYear}`}
              className={`gal-grid${view === "list" ? " gal-grid--list" : ""}${animate && !classic ? " gal-grid--animate" : ""}`}
            >
              {filtered.map((event, i) =>
                classic ? (
                  <EventCard
                    key={event.id}
                    event={event}
                    onOpen={(ev, idx) => setLightbox({ event: ev, index: idx })}
                  />
                ) : (
                  <EventTile
                    key={event.id}
                    event={event}
                    index={i}
                    onOpen={(ev, idx) => setLightbox({ event: ev, index: idx })}
                  />
                ),
              )}
            </div>
          )}
        </div>
      </section>

      {/* ── LIGHTBOX ── */}
      {lightbox && (
        <Lightbox
          event={lightbox.event}
          startIndex={lightbox.index}
          onClose={() => setLightbox(null)}
        />
      )}
    </div>
  );
}
