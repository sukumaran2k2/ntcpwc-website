'use client';

import { useEffect, useRef, useState } from 'react';
import SmartLink from '@/components/SmartLink';

function ArrowIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="currentColor" width="13" height="13">
      <path fillRule="evenodd" d="M3 10a.75.75 0 01.75-.75h10.638L10.23 5.29a.75.75 0 111.04-1.08l5.5 5.25a.75.75 0 010 1.08l-5.5 5.25a.75.75 0 11-1.04-1.08l4.158-3.96H3.75A.75.75 0 013 10z" clipRule="evenodd"/>
    </svg>
  );
}

function ProductCard({ p, i, view }) {
  if (view === 'grid') {
    return (
      <SmartLink href={`/products/${p.id}`} className="prod-card prod-card--grid">
        <div className="prod-card__img-wrap">
          <img src={p.cover} alt={p.name} className="prod-card__img" />
          <div className="prod-card__overlay" />
          <span className="prod-card__tag" style={{ color: p.accent }}>{p.tag}</span>
          <span className="prod-card__num">{String(i + 1).padStart(2, '0')}</span>
        </div>
        <div className="prod-card__body">
          <h2 className="prod-card__name">{p.name}</h2>
          <p className="prod-card__tagline">{p.tagline}</p>
          <span className="prod-card__cta">
            Explore product
            <ArrowIcon />
          </span>
        </div>
      </SmartLink>
    );
  }
  return (
    <SmartLink href={`/products/${p.id}`} className="prod-card prod-card--row">
      <div className="prod-card__img-wrap">
        <img src={p.cover} alt={p.name} className="prod-card__img" />
        <span className="prod-card__num">{String(i + 1).padStart(2, '0')}</span>
      </div>
      <div className="prod-card__body">
        <span className="prod-card__tag" style={{ color: p.accent }}>{p.tag}</span>
        <h2 className="prod-card__name">{p.name}</h2>
        <p className="prod-card__tagline">{p.tagline}</p>
        <span className="prod-card__cta">
          Explore product
          <ArrowIcon />
        </span>
      </div>
    </SmartLink>
  );
}

function ProductsCanvas() {
  const canvasRef = useRef(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animId, W, H, t = 0;
    const ship = { x: -120, y: 0, speed: 0.4 };
    const buoys = [];
    function resize() {
      W = canvas.width = canvas.offsetWidth;
      H = canvas.height = canvas.offsetHeight;
      ship.y = H * 0.62;
      buoys.length = 0;
      for (let i = 0; i < 5; i++)
        buoys.push({ x: (W/5)*i+W/10, baseY: H*0.58+Math.random()*30, phase: Math.random()*Math.PI*2, size: 4+Math.random()*3 });
    }
    function drawShip(x, y) {
      ctx.save(); ctx.translate(x, y);
      const a = 0.28, c = `rgba(93,160,203,${a})`, cd = `rgba(70,120,170,${a})`;
      ctx.beginPath(); ctx.moveTo(-95,2); ctx.lineTo(-95,16); ctx.lineTo(75,16); ctx.lineTo(90,8); ctx.lineTo(90,2); ctx.closePath(); ctx.fillStyle=cd; ctx.fill();
      ctx.fillStyle=`rgba(93,160,203,${a*0.5})`; ctx.fillRect(-95,2,185,4);
      ctx.fillStyle=c; ctx.fillRect(-88,-24,30,26);
      ctx.fillStyle=`rgba(180,220,255,${a*1.3})`; for(let i=0;i<3;i++) ctx.fillRect(-85+i*9,-18,6,5);
      ctx.fillStyle=cd; ctx.fillRect(-86,-30,26,7);
      ctx.beginPath(); ctx.moveTo(-75,-30); ctx.lineTo(-75,-54); ctx.strokeStyle=`rgba(93,160,203,${a*1.2})`; ctx.lineWidth=1.5; ctx.stroke();
      const cc=[`rgba(93,160,203,${a})`,`rgba(70,140,190,${a*1.1})`,`rgba(50,110,160,${a*0.9})`];
      [{x:-42},{x:3},{x:48}].forEach((s,si)=>{for(let row=0;row<2;row++)for(let col=0;col<2;col++){ctx.fillStyle=cc[(si+row+col)%3];ctx.fillRect(s.x+col*19,-6-row*11,18,10);ctx.strokeStyle=`rgba(20,60,100,${a*0.5})`;ctx.lineWidth=0.5;ctx.strokeRect(s.x+col*19,-6-row*11,18,10);}});
      for(let i=1;i<=4;i++){ctx.beginPath();ctx.moveTo(-95-i*14,i*2.5);ctx.lineTo(-95-i*14,i*2.5+7);ctx.strokeStyle=`rgba(93,160,203,${a*(1-i*0.2)})`;ctx.lineWidth=1;ctx.stroke();}
      ctx.restore();
    }
    function drawWaves(o,a,amp,yB,f){ctx.beginPath();ctx.moveTo(0,H);for(let x=0;x<=W;x+=4){const y=yB+Math.sin((x*f)+o)*amp+Math.sin((x*f*0.5)+o*0.7)*amp*0.5;x===0?ctx.moveTo(x,y):ctx.lineTo(x,y);}ctx.lineTo(W,H);ctx.lineTo(0,H);ctx.closePath();ctx.fillStyle=`rgba(93,160,203,${a})`;ctx.fill();}
    function drawBuoy(bx,by,size){ctx.beginPath();ctx.arc(bx,by,size,0,Math.PI*2);ctx.fillStyle='rgba(246,183,85,0.45)';ctx.fill();ctx.beginPath();ctx.moveTo(bx,by-size);ctx.lineTo(bx,by-size-10);ctx.strokeStyle='rgba(246,183,85,0.35)';ctx.lineWidth=1.5;ctx.stroke();ctx.beginPath();ctx.arc(bx,by-size-10,2.5,0,Math.PI*2);ctx.fillStyle=`rgba(246,183,85,${0.3+Math.sin(t*0.06)*0.3})`;ctx.fill();}
    function drawRadar(){const cx=W*0.88,cy=H*0.28,r=38;ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.strokeStyle='rgba(93,160,203,0.12)';ctx.lineWidth=1;ctx.stroke();[0.6,0.3].forEach(f=>{ctx.beginPath();ctx.arc(cx,cy,r*f,0,Math.PI*2);ctx.strokeStyle='rgba(93,160,203,0.08)';ctx.stroke();});ctx.strokeStyle='rgba(93,160,203,0.1)';ctx.beginPath();ctx.moveTo(cx-r,cy);ctx.lineTo(cx+r,cy);ctx.stroke();ctx.beginPath();ctx.moveTo(cx,cy-r);ctx.lineTo(cx,cy+r);ctx.stroke();const angle=(t*0.025)%(Math.PI*2);ctx.save();ctx.translate(cx,cy);ctx.rotate(angle);ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,r,0,Math.PI*0.4);ctx.closePath();ctx.fillStyle='rgba(93,160,203,0.12)';ctx.fill();ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(r,0);ctx.strokeStyle='rgba(93,160,203,0.5)';ctx.lineWidth=1.5;ctx.stroke();ctx.restore();ctx.beginPath();ctx.arc(cx+14,cy-10,2,0,Math.PI*2);ctx.fillStyle=`rgba(93,160,203,${0.4+Math.sin(t*0.08)*0.4})`;ctx.fill();}
    function draw(){t++;ctx.clearRect(0,0,W,H);drawWaves(t*0.012,0.06,18,H*0.72,0.008);drawWaves(t*0.018+1,0.08,13,H*0.68,0.011);drawWaves(t*0.022+2,0.1,9,H*0.65,0.014);for(const b of buoys){drawBuoy(b.x,b.baseY+Math.sin(t*0.022+b.phase)*5,b.size);}ship.x+=ship.speed;if(ship.x>W+140)ship.x=-140;drawShip(ship.x,ship.y+Math.sin(t*0.02)*3);drawRadar();ctx.beginPath();ctx.moveTo(0,H*0.63);ctx.lineTo(W,H*0.63);ctx.strokeStyle='rgba(93,160,203,0.08)';ctx.lineWidth=1;ctx.stroke();animId=requestAnimationFrame(draw);}
    resize(); draw();
    const ro=new ResizeObserver(resize); ro.observe(canvas);
    return ()=>{cancelAnimationFrame(animId);ro.disconnect();};
  },[]);
  return <canvas ref={canvasRef} className="prod-canvas" />;
}

function CategorySubsection({ sub }) {
  if (sub.products.length === 0) return null;
  return (
    <div className="prod-cat-sub">
      <h3 className="prod-cat-sub__name">{sub.name}</h3>
      <div className="prod-grid-inner--row prod-cat-sub__grid">
        {sub.products.map((p, i) => <ProductCard key={p.id} p={p} i={i} view="row" />)}
      </div>
    </div>
  );
}

function CategorySection({ cat }) {
  const count = cat.subcategories.reduce((n, s) => n + s.products.length, 0);
  if (count === 0) return null;
  return (
    <div className="prod-cat-section">
      <div className="prod-cat-section__head">
        <h2 className="prod-cat-section__name">{cat.name}</h2>
        {cat.description && <p className="prod-cat-section__desc">{cat.description}</p>}
      </div>
      {cat.subcategories.map((s) => <CategorySubsection key={s.id} sub={s} />)}
    </div>
  );
}

function CategoryTiles({ categories, onSelect }) {
  return (
    <div className="prod-cat-tiles">
      {categories.map((cat) => {
        const count = cat.subcategories.reduce((n, s) => n + s.products.length, 0);
        return (
          <button key={cat.id} type="button" className="prod-cat-tile" onClick={() => onSelect(cat.id)}>
            <h3 className="prod-cat-tile__name">{cat.name}</h3>
            {cat.description && <p className="prod-cat-tile__desc">{cat.description}</p>}
            <span className="prod-cat-tile__count">{count} product{count === 1 ? '' : 's'} · {cat.subcategories.length} area{cat.subcategories.length === 1 ? '' : 's'}</span>
          </button>
        );
      })}
    </div>
  );
}

export default function Products({ products, categories = [] }) {
  const [mode, setMode] = useState('all');
  const [view, setView] = useState('row');
  const [activeCategory, setActiveCategory] = useState(null);

  const active = categories.find((c) => c.id === activeCategory) ?? null;

  return (
    <div className="prod-page">

      {/* HERO */}
      <section className="prod-hero">
        <ProductsCanvas />
        <div className="prod-hero__inner">
          <div className="prod-hero__left">
            <p className="prod-eyebrow">Our Products</p>
            <h1 className="prod-hero__h">Products</h1>
          </div>
          <div className="prod-hero__right">
            <p className="prod-hero__sub">Indigenous technology solutions for India's ports and waterways — built entirely at IIT Madras.</p>
            <p className="prod-hero__meta">{products.length} products · IIT Madras</p>
          </div>
        </div>
      </section>

      {/* GRID */}
      <section className="prod-grid-section">
        <div className="prod-mode-toggle" role="group" aria-label="Browse mode">
          {[
            { key: 'all', label: 'All Products' },
            { key: 'grouped', label: 'Grouped by Category' },
            { key: 'drilldown', label: 'Drill-down by Category' },
          ].map((m) => (
            <button
              key={m.key}
              type="button"
              className={`prod-mode-toggle__btn${mode === m.key ? ' is-active' : ''}`}
              aria-pressed={mode === m.key}
              onClick={() => { setMode(m.key); setActiveCategory(null); }}
            >
              {m.label}
            </button>
          ))}
        </div>

        {mode === 'all' && (
          <>
            <div className="prod-view-toggle" role="group" aria-label="Product list layout">
              <button
                type="button"
                className={`prod-view-toggle__btn${view === 'row' ? ' is-active' : ''}`}
                aria-pressed={view === 'row'}
                onClick={() => setView('row')}
              >
                <svg viewBox="0 0 20 20" fill="currentColor" width="14" height="14">
                  <path d="M3 4.5A1.5 1.5 0 014.5 3h11A1.5 1.5 0 0117 4.5v3A1.5 1.5 0 0115.5 9h-11A1.5 1.5 0 013 7.5v-3zM3 12.5A1.5 1.5 0 014.5 11h11a1.5 1.5 0 011.5 1.5v3a1.5 1.5 0 01-1.5 1.5h-11A1.5 1.5 0 013 15.5v-3z"/>
                </svg>
                List
              </button>
              <button
                type="button"
                className={`prod-view-toggle__btn${view === 'grid' ? ' is-active' : ''}`}
                aria-pressed={view === 'grid'}
                onClick={() => setView('grid')}
              >
                <svg viewBox="0 0 20 20" fill="currentColor" width="14" height="14">
                  <path d="M3 4.5A1.5 1.5 0 014.5 3h3A1.5 1.5 0 019 4.5v3A1.5 1.5 0 017.5 9h-3A1.5 1.5 0 013 7.5v-3zM11 4.5A1.5 1.5 0 0112.5 3h3A1.5 1.5 0 0117 4.5v3A1.5 1.5 0 0115.5 9h-3A1.5 1.5 0 0111 7.5v-3zM3 12.5A1.5 1.5 0 014.5 11h3a1.5 1.5 0 011.5 1.5v3A1.5 1.5 0 017.5 17h-3A1.5 1.5 0 013 15.5v-3zM11 12.5a1.5 1.5 0 011.5-1.5h3a1.5 1.5 0 011.5 1.5v3a1.5 1.5 0 01-1.5 1.5h-3a1.5 1.5 0 01-1.5-1.5v-3z"/>
                </svg>
                Grid
              </button>
            </div>
            <div className={`prod-grid-inner prod-grid-inner--${view}`}>
              {products.map((p, i) => (
                <ProductCard key={p.id} p={p} i={i} view={view} />
              ))}
            </div>
          </>
        )}

        {mode === 'grouped' && (
          <div className="prod-cat-grouped">
            {categories.map((cat) => <CategorySection key={cat.id} cat={cat} />)}
          </div>
        )}

        {mode === 'drilldown' && !active && (
          <CategoryTiles categories={categories} onSelect={setActiveCategory} />
        )}

        {mode === 'drilldown' && active && (
          <div className="prod-cat-drilldown">
            <button type="button" className="prod-cat-back" onClick={() => setActiveCategory(null)}>
              ← Back to categories
            </button>
            <CategorySection cat={active} />
          </div>
        )}
      </section>

    </div>
  );
}