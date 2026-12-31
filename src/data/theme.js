import {
  Cable,
  CircleUser,
  Clock,
  ClipboardList,
  Cog,
  Columns2,
  Disc3,
  Drum,
  Dumbbell,
  Ellipsis,
  Flame,
  Guitar,
  Headphones,
  Heart,
  Lasso,
  LayoutGrid,
  MicVocal,
  Move3d,
  Music,
  PersonStanding,
  Play,
  Radio,
  Settings,
  Sparkles,
  Users,
  Weight,
  Zap,
} from 'lucide-react';
import DancerIcon from '../components/DancerIcon.jsx';

// גוונים רכים שנקראים היטב על הרקע הכהה. אין להם משמעות של מצב: ירוק מלא, אדום וצהוב שמורים לפעולות
const SKY = '#7dd3fc';
const PEACH = '#fdba74';
const ROSE = '#fda4af';
const VIOLET = '#c4b5fd';
const MINT = '#6ee7b7';
const SAND = '#fcd980';

/** הצבע והאייקון של כל מסך ראשי, בתפריט ובכותרות. */
export const SECTIONS = {
  programs: { Icon: ClipboardList, tint: SKY },
  exercises: { Icon: Dumbbell, tint: PEACH },
  aerobic: { Icon: DancerIcon, tint: SAND },
  body: { Icon: PersonStanding, tint: ROSE },
  trainees: { Icon: Users, tint: VIOLET },
  music: { Icon: Music, tint: MINT },
  sensors: { Icon: Move3d, tint: SKY },
  account: { Icon: CircleUser, tint: SAND },
  settings: { Icon: Settings, tint: SKY },
  // רק בממשק החדש
  home: { Icon: Play, tint: MINT },
  more: { Icon: Ellipsis, tint: VIOLET },
};

export const COACH_TINT = SAND;

/** הקטגוריות של התוכניות השמורות */
export const CATEGORY_THEME = {
  all: { Icon: LayoutGrid, tint: PEACH },
  favorites: { Icon: Heart, tint: ROSE },
  recent: { Icon: Clock, tint: SKY },
  ai: { Icon: Sparkles, tint: VIOLET },
  quick: { Icon: Zap, tint: MINT },
};

/**
 * הצבע של כל קבוצת שרירים, והחלק של ציור הגוף שמשמש לה כאייקון.
 * crop - viewBox בקואורדינטות של הציור
 */
export const MUSCLE_THEME = {
  chest: { tint: ROSE, view: 'front', marked: ['chest'], crop: '226 268 276 276' },
  shoulders: { tint: PEACH, view: 'front', marked: ['shoulders', 'traps'], crop: '182 190 362 362' },
  legs: { tint: MINT, view: 'front', marked: ['quads', 'adductors'], crop: '194 640 340 340' },
  back: {
    tint: SKY,
    view: 'back',
    marked: ['traps', 'upperBack', 'lowerBack'],
    crop: '924 290 320 320',
  },
  arms: { tint: VIOLET, view: 'front', marked: ['biceps', 'triceps'], crop: '112 352 210 210' },
  abs: { tint: SAND, view: 'front', marked: ['abs', 'obliques'], crop: '239 420 250 250' },
};

export const EQUIPMENT_ICONS = {
  all: LayoutGrid,
  barbell: Weight,
  dumbbell: Dumbbell,
  cable: Cable,
  machine: Cog,
  smith: Columns2,
  bodyweight_gear: PersonStanding,
  bands_straps_kettlebell: Lasso,
};

/** לפי המזהים שב-stations.js */
const STATION_THEME = {
  'fip-pop': { Icon: Disc3, tint: ROSE },
  'fip-electro': { Icon: Zap, tint: VIOLET },
  'fip-hiphop': { Icon: MicVocal, tint: SAND },
  'fip-groove': { Icon: Drum, tint: PEACH },
  rock: { Icon: Guitar, tint: ROSE },
  'fip-metal': { Icon: Flame, tint: PEACH },
  'radio-paradise': { Icon: Headphones, tint: MINT },
};

/** הלוגואים של התחנות: קובץ בשם <id>.webp. לתחנה בלי קובץ מוצגים התדר או אייקון. */
const LOGO_FILES = import.meta.glob('../assets/stations/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
});
export const stationLogo = (id) => LOGO_FILES[`../assets/stations/${id}.webp`];

const STATION_TINTS = [SKY, PEACH, MINT, VIOLET, ROSE, SAND];
export const stationTheme = (id, index) =>
  STATION_THEME[id] ?? { Icon: Radio, tint: STATION_TINTS[index % STATION_TINTS.length] };
