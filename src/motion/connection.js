/*
 * חיבור ישיר בין הטלפון לטלוויזיה (WebRTC), בשביל עשרות עדכונים בשנייה.
 * החשבון משמש רק להיכרות: הטלפון כותב בו motionOffer, והטלוויזיה עונה ב-motionAnswer.
 * link - { send(field, value), watch(field, onChange) } מתוך useCloudSync
 */
const CONFIG = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] };
const GATHER_MS = 1500;
const ANSWER_MS = 9000;
const CONNECT_MS = 10000;
export const OFFER_MAX_AGE_MS = 5 * 60 * 1000; // השעונים של המכשירים לא תמיד זהים

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// כל הכתובות נשלחות יחד עם התיאור, ולכן מחכים שהן ייאספו
async function describe(peer, description) {
  await peer.setLocalDescription(description);
  const gathered = new Promise((resolve) => {
    const check = () => peer.iceGatheringState === 'complete' && resolve();
    peer.addEventListener('icegatheringstatechange', check);
    check();
  });
  await Promise.race([gathered, wait(GATHER_MS)]);
  return peer.localDescription.sdp;
}

/** צד הטלפון. מחזיר { send, close }, או נכשל עם 'tv' כשאין תשובה ו-'network' כשאין חיבור */
export async function callTv(link, { onClose, onData, signal, workout }) {
  const peer = new RTCPeerConnection(CONFIG);
  // עדכון שאבד לא נשלח שוב: עד שיגיע כבר יהיה חדש ממנו
  const channel = peer.createDataChannel('motion', { ordered: false, maxRetransmits: 0 });
  const id = Math.random().toString(36).slice(2);
  let stopWatching = () => {};
  let connected = false;

  const close = () => {
    stopWatching();
    peer.close();
  };
  const orFail = (promise, ms, reason) =>
    Promise.race([
      promise,
      wait(ms).then(() => Promise.reject(new Error(reason))),
      new Promise((_, reject) => {
        signal.addEventListener('abort', () => reject(new Error('aborted')));
      }),
    ]);

  try {
    const opened = new Promise((resolve) => {
      channel.onopen = resolve;
    });
    const answered = new Promise((resolve) => {
      stopWatching = link.watch('motionAnswer', (answer) => answer?.id === id && resolve(answer.sdp));
    });
    const sdp = await describe(peer, await peer.createOffer());
    if (signal.aborted) throw new Error('aborted');
    link.send('motionOffer', { id, at: Date.now(), sdp, workout }).catch(() => {});
    const answer = await orFail(answered, ANSWER_MS, 'tv');
    await peer.setRemoteDescription({ type: 'answer', sdp: answer });
    await orFail(opened, CONNECT_MS, 'network');
    connected = true;
  } catch (error) {
    close();
    throw error;
  } finally {
    stopWatching();
    // טלוויזיה שתיפתח אחר כך לא תענה לבקשה ישנה
    link.send('motionOffer', {}).catch(() => {});
  }

  channel.onmessage = ({ data }) => onData(JSON.parse(data));
  channel.onclose = () => connected && onClose();
  return {
    send(data) {
      // כשהרשת איטית מדלגים, כדי שלא ייווצר תור
      if (channel.readyState === 'open' && channel.bufferedAmount < 2000) {
        channel.send(JSON.stringify(data));
      }
    },
    close() {
      connected = false;
      close();
    },
  };
}

/** צד הטלוויזיה: עונה לטלפון שמתקשר, ומעביר את מה שהוא שולח. מחזיר { send, stop } */
export function answerPhone(link, onData) {
  let peer = null;
  let currentId = null;
  let open = null;

  const answer = async ({ id, sdp }) => {
    peer?.close();
    const next = new RTCPeerConnection(CONFIG);
    peer = next;
    next.ondatachannel = ({ channel }) => {
      open = channel;
      channel.onmessage = ({ data }) => peer === next && onData(JSON.parse(data));
    };
    await next.setRemoteDescription({ type: 'offer', sdp });
    const answerSdp = await describe(next, await next.createAnswer());
    if (peer === next) await link.send('motionAnswer', { id, sdp: answerSdp });
  };

  const stopWatching = link.watch('motionOffer', (offer) => {
    if (!offer?.id || offer.id === currentId || Date.now() - offer.at > OFFER_MAX_AGE_MS) return;
    currentId = offer.id;
    answer(offer).catch(() => {});
  });

  return {
    send(data) {
      if (open?.readyState === 'open') open.send(JSON.stringify(data));
    },
    stop() {
      stopWatching();
      peer?.close();
      peer = null;
    },
  };
}
