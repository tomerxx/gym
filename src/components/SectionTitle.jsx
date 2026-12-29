import React from 'react';
import '../styles/section-title.css';

/** אייקון על רקע עדין באותו צבע. */
export function IconChip({ Icon, tint, small }) {
  return (
    <span className={`icon-chip${small ? ' icon-chip--small' : ''}`} style={{ '--tint': tint }}>
      <Icon aria-hidden="true" />
    </span>
  );
}

/** כותרת צבעונית עם אייקון. as - התג, h1 או h2 */
export default function SectionTitle({ as: Tag = 'h2', Icon, tint, className, children }) {
  return (
    <Tag className={`section-title ${className}`} style={{ '--tint': tint }}>
      <IconChip Icon={Icon} tint={tint} />
      <span className="section-title__text">{children}</span>
    </Tag>
  );
}
