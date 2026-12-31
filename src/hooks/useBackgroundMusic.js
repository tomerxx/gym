import { useEffect, useRef } from 'react';
import { findStation } from '../data/stations.js';

/**
 * אפליקציית האנדרואיד (מגרסה 1.8) ממשיכה לנגן ברקע רק כשהאתר מודיע לה שיש מוזיקה,
 * ומעבירה אליו את הכפתורים שבהתראה.
 * enabled - רק בטלפון. בטלוויזיה המוזיקה נעצרת כשיוצאים מהאפליקציה.
 */
export function useBackgroundMusic(radio, enabled) {
  const { stationId, status } = radio;
  const playing = enabled && (status === 'playing' || status === 'loading');
  const { name } = findStation(stationId);

  useEffect(() => {
    window.GymMusic?.update(playing, name);
  }, [playing, name]);

  const latest = useRef();
  latest.current = { radio, playing };

  useEffect(() => {
    window.gymMusicCommand = (command) => {
      const { radio: current, playing: isPlaying } = latest.current;
      if (command === 'next') current.changeStation(1);
      else if (command === 'previous') current.changeStation(-1);
      else if ((command === 'play') !== isPlaying) current.toggle();
    };
    return () => delete window.gymMusicCommand;
  }, []);
}
