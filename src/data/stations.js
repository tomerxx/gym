/**
 * תחנות הרדיו במסך "מוזיקה". הכתובות חייבות להיות https, כי האתר עצמו ב-https.
 * לפני שמוסיפים תחנה בודקים שהיא באמת מתנגנת באפליקציה.
 */
export const STATIONS = [
  { id: 'glglz', name: 'גלגלצ', genre: 'להיטים', url: 'https://glzwizzlv.bynetcdn.com/glglz_mp3' },
  {
    id: 'fip-pop',
    name: 'FIP Pop',
    genre: 'פופ',
    url: 'https://icecast.radiofrance.fr/fippop-midfi.mp3',
  },
  {
    id: 'fip-electro',
    name: 'FIP Electro',
    genre: 'אלקטרוני',
    url: 'https://icecast.radiofrance.fr/fipelectro-midfi.mp3',
  },
  {
    id: 'fip-hiphop',
    name: 'FIP Hip-Hop',
    genre: 'היפ הופ',
    url: 'https://icecast.radiofrance.fr/fiphiphop-midfi.mp3',
  },
  {
    id: 'fip-groove',
    name: 'FIP Groove',
    genre: 'פאנק וגרוב',
    url: 'https://icecast.radiofrance.fr/fipgroove-midfi.mp3',
  },
  {
    id: 'rock',
    name: 'Radio Paradise Rock',
    genre: 'רוק',
    url: 'https://stream.radioparadise.com/rock-128',
  },
  {
    id: 'fip-metal',
    name: 'FIP Metal',
    genre: 'מטאל',
    url: 'https://icecast.radiofrance.fr/fipmetal-midfi.mp3',
  },
  {
    id: 'radio-paradise',
    name: 'Radio Paradise',
    genre: 'מיקס רגוע ומגוון',
    url: 'https://stream.radioparadise.com/mp3-128',
  },
];

export const findStation = (id) => STATIONS.find((station) => station.id === id);
