import React, { useEffect, useRef, useState } from 'react';
import { Smartphone } from 'lucide-react';

/** הכתובת ברשת הביתית שהכפתור שולח אליה, כולל הפורט. */
const PHONE_URL = 'http://192.168.1.113:1111/';

const TIMEOUT_MS = 5000;
const FEEDBACK_MS = 2000;

/** כפתור ניסיוני, לא קשור לאימונים: לחיצה שולחת בקשת HTTP. ירוק = נשלח, אדום = נכשל. */
export default function PhoneButton() {
  const [status, setStatus] = useState('idle');
  const timer = useRef();

  useEffect(() => () => clearTimeout(timer.current), []);

  const send = async () => {
    if (status === 'sending') return;
    clearTimeout(timer.current);
    setStatus('sending');
    let result = 'error';
    if (PHONE_URL) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);
      try {
        // no-cors: הבקשה יוצאת גם לשרת שלא מאשר אתרים אחרים, אבל אי אפשר לקרוא את התשובה
        await fetch(PHONE_URL, { mode: 'no-cors', cache: 'no-store', signal: controller.signal });
        result = 'sent';
      } catch {
        // השרת לא ענה, או שהדפדפן חסם את הבקשה
      } finally {
        clearTimeout(timeout);
      }
    }
    setStatus(result);
    timer.current = setTimeout(() => setStatus('idle'), FEEDBACK_MS);
  };

  return (
    <button
      type="button"
      className={`btn header__phone header__phone--${status}`}
      aria-label="טלפון"
      data-header-only
      onClick={send}
    >
      <Smartphone width="13" height="13" aria-hidden="true" />
    </button>
  );
}
