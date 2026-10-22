'use client';

import { useState } from 'react';
import SmartLink from '@/components/SmartLink';

// One-line notice above the navigation bar, controlled from Strapi → Site Settings → Announcement banner.
export default function AnnouncementBar({ announcement }) {
  const [dismissed, setDismissed] = useState(false);
  if (!announcement || dismissed) return null;

  const { message, linkLabel, linkUrl, tone } = announcement;
  return (
    <div className={`announce announce--${tone}`} role="region" aria-label="Announcement">
      <p className="announce__text">
        {message}
        {linkLabel && linkUrl ? (
          <>
            {' '}
            <SmartLink
              href={linkUrl}
              className="announce__link"
              target={linkUrl.startsWith('http') ? '_blank' : undefined}
              rel={linkUrl.startsWith('http') ? 'noopener noreferrer' : undefined}
            >
              {linkLabel} →
            </SmartLink>
          </>
        ) : null}
      </p>
      <button type="button" className="announce__close" onClick={() => setDismissed(true)} aria-label="Dismiss announcement">
        ×
      </button>
    </div>
  );
}
