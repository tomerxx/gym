import React from 'react';

/** הפרצוף של הדמות הרוקדת, כאייקון. הצבעים הם שלה, ולא של הלשונית */
export default function DancerIcon(props) {
  return (
    <svg viewBox="0 0 24 24" fill="none" strokeLinecap="round" {...props}>
      <path d="M8.6 5.2 7.6 2.4M12 4.6V1.4M15.4 5.2l1-2.8" stroke="#a16b4b" strokeWidth="2.6" />
      <circle cx="2.9" cy="14" r="2.1" fill="#e8a37f" />
      <circle cx="21.1" cy="14" r="2.1" fill="#e8a37f" />
      <circle cx="12" cy="13.4" r="9.4" fill="#f6bd98" />
      <path d="M3.3 9.8a9.4 9.4 0 0 1 17.4 0Z" fill="#a16b4b" />
      <path d="M3.4 9.6Q12 5.6 20.6 9.6" stroke="#22d3ee" strokeWidth="3" />
      <circle cx="8.5" cy="13.8" r="2.7" fill="#fff" />
      <circle cx="15.5" cy="13.8" r="2.7" fill="#fff" />
      <circle cx="9" cy="14" r="1.35" fill="#1e1b3a" />
      <circle cx="15" cy="14" r="1.35" fill="#1e1b3a" />
      <path d="M8.6 18.1h6.8a3.4 3.1 0 0 1-6.8 0Z" fill="#9f1239" />
    </svg>
  );
}
