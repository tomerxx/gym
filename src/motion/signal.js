// הטלפון על היד ולא רואים את המסך, ולכן יש צליל ורטט
export function createSignal() {
  let audio = null;
  try {
    audio = new AudioContext();
  } catch {
    // בלי צליל
  }
  return {
    play(frequency, seconds) {
      navigator.vibrate?.(seconds * 1000);
      if (!audio) return;
      const tone = audio.createOscillator();
      const volume = audio.createGain();
      volume.gain.value = 0.25;
      tone.frequency.value = frequency;
      tone.connect(volume).connect(audio.destination);
      tone.start();
      tone.stop(audio.currentTime + seconds);
    },
    close: () => audio?.close().catch(() => {}),
  };
}
