import React from 'react';
import '../styles/action-bar.css';

/**
 * סרגל פעולות שנשאר בתחתית המסך.
 * בשלט מגיעים אליו בחץ שמאלה מקצה רשת התרגילים, לכפתור עם data-bar-focus.
 */
export default function ActionBar({ title, error, children }) {
  return (
    <div className="action-bar" data-action-bar>
      <div>
        <div className="action-bar__title">{title}</div>
        {error ? (
          <div className="action-bar__error" role="alert">
            {error}
          </div>
        ) : (
          <div className="action-bar__hint">חץ שמאלה בקצה הרשימה מגיע לכאן</div>
        )}
      </div>
      <div className="action-bar__buttons">{children}</div>
    </div>
  );
}
