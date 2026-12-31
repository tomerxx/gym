import React, { useState } from 'react';
import { PersonStanding } from 'lucide-react';
import { SideChoice, loadSide } from './DanceRemote.jsx';
import '../styles/dance.css';

/** הטלפון: החלון שקופץ כשבטלוויזיה נכנסו ל"אירובי". */
export default function DanceInvite({ onStart, onClose }) {
  const [side, setSide] = useState(loadSide);
  return (
    <div className="dance-invite">
      <div className="dance-invite__box" role="dialog" aria-modal="true" aria-labelledby="dance-invite-title">
        <h2 id="dance-invite-title" className="dance-remote__title">
          לרקוד עם הדמות בטלוויזיה?
        </h2>
        <SideChoice side={side} onChange={setSide} />
        <button type="button" className="btn sensors-remote__main" onClick={() => onStart(side)}>
          <PersonStanding aria-hidden="true" />
          מתחילים
        </button>
        <button type="button" className="btn sensors-remote__secondary" onClick={onClose}>
          לא עכשיו
        </button>
      </div>
    </div>
  );
}
