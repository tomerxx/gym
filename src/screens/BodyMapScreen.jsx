import React, { useState } from 'react';
import { Target } from 'lucide-react';
import BodyFigure from '../components/BodyFigure.jsx';
import SectionTitle from '../components/SectionTitle.jsx';
import { BODY_VIEWS } from '../data/bodyPaths.js';
import {
  BODY_REGIONS,
  buildProgram,
  countRegionExercises,
  getExercisesPerRegion,
  getSelectedRegions,
} from '../data/muscles.js';
import { SECTIONS } from '../data/theme.js';
import '../styles/body-map.css';

/*
 * נקודות העצירה של השלט על הגוף: [x, y, רוחב, גובה] בקואורדינטות של הציור.
 * הן לא חופפות, והזרוע, האמה וכף היד זו מתחת לזו, כדי שהחצים יעברו ביניהן לפי המיקום. בעכבר לוחצים על השריר עצמו.
 */
const STOPS = {
  front: {
    traps: [300, 256, 130, 30],
    shoulders: [195, 290, 339, 40],
    chest: [255, 338, 218, 92],
    arms: [182, 405, 62, 90],
    forearms: [110, 505, 100, 187],
    hands: [53, 695, 105, 120],
    abs: [306, 440, 117, 200],
    legs: [241, 667, 246, 280],
    calves: [251, 1000, 226, 215],
  },
  back: {
    traps: [1019, 256, 130, 30],
    shoulders: [914, 290, 339, 38],
    back: [970, 338, 228, 270],
    arms: [899, 400, 62, 120],
    forearms: [830, 528, 100, 164],
    hands: [773, 695, 105, 120],
    glutes: [976, 620, 214, 150],
    legs: [962, 785, 243, 165],
    calves: [970, 980, 227, 270],
  },
};

const VIEWS = [
  { id: 'front', name: 'מלפנים' },
  { id: 'back', name: 'מאחור' },
];

const findRegion = (muscle) => BODY_REGIONS.find((region) => region.muscles.includes(muscle));

const TOUCH_RADIUS = 18; // בפיקסלים

// אצבע לא מדייקת בשריר קטן: מחפשים את השריר הקרוב ביותר לנקודת הלחיצה
function findRegionNear(x, y) {
  for (let radius = 2; radius <= TOUCH_RADIUS; radius += 2) {
    for (let step = 0; step < 16; step += 1) {
      const angle = (step / 16) * 2 * Math.PI;
      const el = document.elementFromPoint(
        x + Math.cos(angle) * radius,
        y + Math.sin(angle) * radius
      );
      const region = el?.dataset.muscle && findRegion(el.dataset.muscle);
      if (region) return region;
    }
  }
  return null;
}

/** מה להגיד על אזור שאין לו מספיק תרגילים לתוכנית, או null */
function regionWarning(region, wanted, isVisible) {
  const total = countRegionExercises(region);
  if (total === 0) return 'חסר במאגר: אין תרגיל לאזור הזה';
  if (buildProgram([region.id], isVisible).exerciseIds.length === 0) return 'כל התרגילים כבויים';
  if (total >= wanted) return null;
  return `חסר במאגר: יש רק ${total === 1 ? 'תרגיל אחד' : `${total} תרגילים`}`;
}

function stopStyle(view, [x, y, width, height]) {
  const [left, top, fullWidth, fullHeight] = BODY_VIEWS[view].viewBox.split(' ').map(Number);
  return {
    left: `${((x - left) / fullWidth) * 100}%`,
    top: `${((y - top) / fullHeight) * 100}%`,
    width: `${(width / fullWidth) * 100}%`,
    height: `${(height / fullHeight) * 100}%`,
  };
}

/** סימון שרירים על הגוף ובניית תוכנית לפיהם. */
export default function BodyMapScreen({
  mobile,
  selectedIds,
  onToggle,
  onClear,
  onBuild,
  isVisible,
}) {
  const [active, setActive] = useState(null);
  // הדמות שנמצאים עליה: רק בה מסומן הפוקוס, כדי שיהיה ברור איפה עומדים
  const [activeView, setActiveView] = useState(null);

  const activate = (view, region) => {
    setActive(region);
    setActiveView(region && view);
  };

  // לחיצה על שריר עצמו או על כפתור מטופלת אצלם. כאן רק לחיצה שנפלה לידם
  const handleFigureClick = (e) => {
    if (e.target.closest('button') || findRegion(e.target.dataset.muscle)) return;
    const region = findRegionNear(e.clientX, e.clientY);
    if (region) onToggle(region.id);
  };

  const regions = getSelectedRegions(selectedIds);
  const program = buildProgram(selectedIds, isVisible);
  const marked = regions.flatMap((region) => region.muscles);

  return (
    <main className="body-map">
      <section className="panel body-map__body" aria-label="מפת הגוף">
        <p className="body-map__status">
          {active ? (
            <>
              <strong>{active.name}</strong>
              {active.note && ` (${active.note})`} •{' '}
              {VIEWS.find((item) => item.id === activeView).name} •{' '}
              {selectedIds.includes(active.id) ? 'לחיצה מסירה את הסימון' : 'לחיצה מסמנת'}
            </>
          ) : (
            'על אילו שרירים עובדים היום?'
          )}
        </p>
        <div className="body-map__views">
          {VIEWS.map(({ id: view, name }) => (
            <figure
              key={view}
              className={`body-map__view${view === activeView ? ' body-map__view--active' : ''}`}
            >
              <div className="body-map__figure" onClick={mobile ? handleFigureClick : undefined}>
                <BodyFigure
                  view={view}
                  marked={marked}
                  active={view === activeView ? active.muscles : undefined}
                  onMuscleClick={(muscle) => {
                    const region = findRegion(muscle);
                    if (region) onToggle(region.id);
                  }}
                  onMuscleHover={(muscle) => activate(view, findRegion(muscle) ?? null)}
                />
                {Object.entries(STOPS[view]).map(([id, box]) => {
                  const region = BODY_REGIONS.find((item) => item.id === id);
                  return (
                    <button
                      key={id}
                      type="button"
                      className={`body-map__stop body-map__stop--${id}`}
                      style={stopStyle(view, box)}
                      aria-label={`${region.name}, ${name}`}
                      aria-pressed={selectedIds.includes(id)}
                      data-autofocus={(view === 'front' && id === 'chest') || undefined}
                      onFocus={() => activate(view, region)}
                      onBlur={() => activate(view, null)}
                      onMouseEnter={() => activate(view, region)}
                      onMouseLeave={() => activate(view, null)}
                      onClick={() => onToggle(id)}
                    />
                  );
                })}
              </div>
              <figcaption className="body-map__caption">{name}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      <section className="panel body-map__side" aria-label="השרירים שנבחרו">
        <SectionTitle Icon={Target} tint={SECTIONS.body.tint} className="panel__title">
          השרירים שבחרתי
        </SectionTitle>
        {regions.length === 0 ? (
          <p className="body-map__empty">
            סמנו שרירים על הגוף, והם יופיעו כאן. לחיצה נוספת מסירה את הסימון.
          </p>
        ) : (
          <>
            <ul className="body-map__list">
              {regions.map((region) => {
                const warning = regionWarning(
                  region,
                  getExercisesPerRegion(regions.length),
                  isVisible
                );
                return (
                  <li key={region.id} className="body-map__item">
                    {region.name}
                    {region.note && <span className="body-map__note">{region.note}</span>}
                    {warning && (
                      <span className="body-map__note body-map__note--warning">{warning}</span>
                    )}
                  </li>
                );
              })}
            </ul>
            <button
              type="button"
              className="btn body-map__build"
              disabled={program.exerciseIds.length === 0}
              onClick={() => onBuild(program)}
            >
              בניית תוכנית ({program.exerciseIds.length} תרגילים)
            </button>
            <button type="button" className="btn body-map__clear" onClick={onClear}>
              ניקוי הסימון
            </button>
          </>
        )}
      </section>
    </main>
  );
}
