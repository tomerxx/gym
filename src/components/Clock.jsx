import React, { useEffect, useState } from 'react';

const getTime = () =>
  new Date().toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit', hour12: false });

/** השעה לפי שעון המכשיר. בודקים כל שנייה, והמסך מתעדכן רק כשהדקה מתחלפת. */
export default function Clock({ className }) {
  const [time, setTime] = useState(getTime);

  useEffect(() => {
    const timer = setInterval(() => setTime(getTime()), 1000);
    return () => clearInterval(timer);
  }, []);

  return <time className={className}>{time}</time>;
}
