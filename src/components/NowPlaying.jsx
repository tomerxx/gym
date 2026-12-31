import React from 'react';
import { findStation } from '../data/stations.js';
import '../styles/now-playing.css';

/** רמקול שפועם כל עוד המוזיקה מתנגנת. */
export function SpeakerIcon({ playing }) {
  return (
    <svg
      className={`speaker${playing ? ' speaker--playing' : ''}`}
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path className="speaker__body" d="M11 5 6.5 9H3v6h3.5l4.5 4Z" />
      <path className="speaker__wave" d="M14.5 9.2a4 4 0 0 1 0 5.6" />
      <path className="speaker__wave speaker__wave--far" d="M17.3 6.4a8 8 0 0 1 0 11.2" />
    </svg>
  );
}

/** התחנה שנבחרה, ליד כפתור הפליי. note - תוספת אחרי השם */
export default function NowPlaying({ stationId, status, note }) {
  if (!stationId) return null;
  return (
    <span className={`now-playing${status === 'playing' ? ' now-playing--active' : ''}`}>
      <SpeakerIcon playing={status === 'playing'} />
      <bdi className="now-playing__name">{findStation(stationId).name}</bdi>
      {note && <span className="now-playing__note">{note}</span>}
    </span>
  );
}
