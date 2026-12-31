import React, { useEffect, useRef, useState } from 'react';
import { Smartphone } from 'lucide-react';
import DanceView from '../dance/DanceView.jsx';
import { DANCE_REQUEST, clearRequest, sendRequest } from '../motion/phoneRequest.js';

const GONE_MS = 5000; // הפסקה קצרה בחיבור לא מחזירה למסך הפתיחה
const SENT_MS = 3000;

/**
 * "אירובי" בטלוויזיה: הדמות רוקדת לבד, ובינתיים קופץ בטלפון חלון. לחיצה בו מחברת אותו לדמות.
 * onOtherMode - הטלפון עבר מהדמות לניסוי אחר של החיישנים
 */
export default function AerobicScreen({ subscribe, link, syncStatus, onLogIn, onOtherMode }) {
  const [step, setStep] = useState(null); // null כל עוד הטלפון לא מחובר
  const [live, setLive] = useState(false);
  const [sent, setSent] = useState(false);
  const sentTimer = useRef(null);
  const online = ['synced', 'syncing'].includes(syncStatus);

  useEffect(() => {
    let gone;
    const unsubscribe = subscribe((pose) => {
      clearTimeout(gone);
      setLive(Boolean(pose));
      if (!pose) gone = setTimeout(() => setStep(null), GONE_MS);
      else if (pose.dance) setStep(pose.dance.step);
      else onOtherMode();
    });
    return () => {
      clearTimeout(gone);
      unsubscribe();
    };
  }, [subscribe]);

  useEffect(() => {
    if (!online) return undefined;
    sendRequest(link, DANCE_REQUEST).catch(() => {});
    return () => clearRequest(link, DANCE_REQUEST);
  }, [online]);

  useEffect(() => () => clearTimeout(sentTimer.current), []);

  const sendAgain = () => {
    sendRequest(link, DANCE_REQUEST)
      .then(() => {
        setSent(true);
        clearTimeout(sentTimer.current);
        sentTimer.current = setTimeout(() => setSent(false), SENT_MS);
      })
      .catch(() => {});
  };

  const renderWaiting = () => {
    if (syncStatus === 'signedOut') {
      return (
        <>
          <div className="dance__title">רוצים לרקוד?</div>
          <div className="dance__hint">מתחברים לאותו חשבון כאן ובטלפון</div>
          <button type="button" className="btn dance__button" onClick={onLogIn}>
            התחברות
          </button>
        </>
      );
    }
    if (!online) {
      return (
        <div className="dance__hint">
          {syncStatus === 'loading' ? 'מתחבר לחשבון…' : 'אין כרגע חיבור לחשבון'}
        </div>
      );
    }
    return (
      <>
        <div className="dance__title">בואו לרקוד!</div>
        <div className="dance__hint">פותחים את האפליקציה בטלפון ולוחצים "מתחילים"</div>
        <button type="button" className="btn dance__button" onClick={sendAgain}>
          <Smartphone aria-hidden="true" />
          {sent ? 'נשלח' : 'שליחה שוב לטלפון'}
        </button>
      </>
    );
  };

  return (
    <DanceView subscribe={subscribe} step={step} live={live} waiting={step === null && renderWaiting()} />
  );
}
