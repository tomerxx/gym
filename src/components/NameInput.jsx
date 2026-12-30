import React, { useState } from 'react';
import { flushSync } from 'react-dom';

/**
 * שדה שם שמותאם לשלט. הוא נעול עד שלוחצים עליו, כדי שהמקלדת של אנדרואיד לא תיפתח
 * בכל פעם שעוברים דרכו בחצים.
 * onDone - אישור במקלדת, אחרי ההקלדה
 * type   - 'text' או 'password'. ב-'email' הדפדפן לא מאפשר להזיז את הסמן
 */
export default function NameInput({ inputRef, onDone, startUnlocked = false, type = 'text', ...props }) {
  const [typing, setTyping] = useState(startUnlocked);

  const startTyping = () => {
    if (typing) return;
    const input = inputRef.current;
    // אנדרואיד פותח את המקלדת רק כשהפוקוס נכנס לשדה שכבר פתוח להקלדה
    input.blur();
    flushSync(() => setTyping(true));
    input.focus();
    input.setSelectionRange(input.value.length, input.value.length);
  };

  // אישור בשלט פותח את המקלדת. אישור במקלדת סוגר אותה ועובר לשלב הבא
  const handleKeyDown = (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    if (e.key !== 'Enter') {
      // במקלדת של מחשב אפשר פשוט להתחיל להקליד
      if (e.key.length === 1) startTyping();
      return;
    }
    e.preventDefault();
    if (e.repeat) return;
    if (typing) onDone();
    else startTyping();
  };

  return (
    <input
      {...props}
      ref={inputRef}
      type={type}
      readOnly={!typing}
      onClick={startTyping}
      onBlur={() => setTyping(false)}
      onKeyDown={handleKeyDown}
      enterKeyHint="done"
    />
  );
}
