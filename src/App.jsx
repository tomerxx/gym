import React, { useEffect, useMemo, useRef, useState } from 'react';

const STORAGE_KEY = 'home_gym_tv_state_v1';

const MUSCLE_GROUPS = [
  'חזה',
  'גב',
  'כתפיים',
  'זרועות',
  'רגליים',
  'בטן וליבה',
];

const INITIAL_EXERCISES = [
  // חזה (3)
  {
    id: 'chest-press',
    muscle: 'חזה',
    title: 'לחיצת חזה במכונה / כבלים',
    description: 'דחיפה קדימה בשליטה עם שכמות צמודות למשענת.',
    gifUrl: 'https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExa3d4Y3h1N2Z0bGZ2Z2J2eG11dG1wM3J4a3h1N2Z0bGZ2Z2J2eCZlcD12MV9naWZzX3NlYXJjaCZjdD1n/3o7TKtnXuB4aj52D6w/giphy.gif',
    defaultWeight: 30,
  },
  {
    id: 'cable-fly',
    muscle: 'חזה',
    title: 'פרפר בכבלים / Pec Deck',
    description: 'קירוב ידיים בקשת קלה תוך שמירה על מרפקים רכים.',
    gifUrl: 'https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExa3d4Y3h1N2Z0bGZ2Z2J2eG11dG1wM3J4a3h1N2Z0bGZ2Z2J2eCZlcD12MV9naWZzX3NlYXJjaCZjdD1n/26AHLBeni0KrF9VI4/giphy.gif',
    defaultWeight: 20,
  },
  {
    id: 'incline-press',
    muscle: 'חזה',
    title: 'לחיצת חזה בשיפוע עליון',
    description: 'דחיפה למעלה וקדימה להדגשת החלק העליון של החזה.',
    gifUrl: 'https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExa3d4Y3h1N2Z0bGZ2Z2J2eG11dG1wM3J4a3h1N2Z0bGZ2Z2J2eCZlcD12MV9naWZzX3NlYXJjaCZjdD1n/l0MYt5jPR6QX5pnqM/giphy.gif',
    defaultWeight: 25,
  },

  // גב (3)
  {
    id: 'lat-pulldown',
    muscle: 'גב',
    title: 'משיכת פולי עליון לחזה',
    description: 'משיכת המוט מטה באמצעות הגב העליון ללא משיכה לאחור מוגזמת.',
    gifUrl: 'https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExa3d4Y3h1N2Z0bGZ2Z2J2eG11dG1wM3J4a3h1N2Z0bGZ2Z2J2eCZlcD12MV9naWZzX3NlYXJjaCZjdD1n/3o6Zt481isNVuQI1l6/giphy.gif',
    defaultWeight: 35,
  },
  {
    id: 'seated-row',
    muscle: 'גב',
    title: 'חתירה בישיבה בכבלים',
    description: 'משיכת הידיות אל הבטן התחתונה תוך קירוב השכמות.',
    gifUrl: 'https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExa3d4Y3h1N2Z0bGZ2Z2J2eG11dG1wM3J4a3h1N2Z0bGZ2Z2J2eCZlcD12MV9naWZzX3NlYXJjaCZjdD1n/xT9IgG50Fb7Mi0prBC/giphy.gif',
    defaultWeight: 35,
  },
  {
    id: 'straight-arm-pulldown',
    muscle: 'גב',
    title: 'משיכת כבל בידיים ישרות',
    description: 'הורדת המוט מטה ביישור כמעט מלא של המרפקים לעבודה על הרחב גבי.',
    gifUrl: 'https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExa3d4Y3h1N2Z0bGZ2Z2J2eG11dG1wM3J4a3h1N2Z0bGZ2Z2J2eCZlcD12MV9naWZzX3NlYXJjaCZjdD1n/l46Cy1rSPK92H2stG/giphy.gif',
    defaultWeight: 20,
  },

  // כתפיים (3)
  {
    id: 'shoulder-press',
    muscle: 'כתפיים',
    title: 'לחיצת כתפיים במכונה / כבלים',
    description: 'לחיצה מעלה בלי לנעול מרפקים בחוזקה ובלי להקשית את הגב.',
    gifUrl: 'https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExa3d4Y3h1N2Z0bGZ2Z2J2eG11dG1wM3J4a3h1N2Z0bGZ2Z2J2eCZlcD12MV9naWZzX3NlYXJjaCZjdD1n/3o7TKP9i2GB3pw6Vfa/giphy.gif',
    defaultWeight: 20,
  },
  {
    id: 'lateral-raise',
    muscle: 'כתפיים',
    title: 'הרחקת כתפיים לצדדים בכבל',
    description: 'הרמת היד הצידה עד גובה הכתף בתנועה מבוקרת.',
    gifUrl: 'https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExa3d4Y3h1N2Z0bGZ2Z2J2eG11dG1wM3J4a3h1N2Z0bGZ2Z2J2eCZlcD12MV9naWZzX3NlYXJjaCZjdD1n/26gsjCZpPolPr3sBy/giphy.gif',
    defaultWeight: 10,
  },
  {
    id: 'reverse-pec-deck',
    muscle: 'כתפיים',
    title: 'פרפר הפוך לכתף אחורית',
    description: 'פתיחת הידיים לאחור להפעלת החלק האחורי של הכתף.',
    gifUrl: 'https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExa3d4Y3h1N2Z0bGZ2Z2J2eG11dG1wM3J4a3h1N2Z0bGZ2Z2J2eCZlcD12MV9naWZzX3NlYXJjaCZjdD1n/l0HlBO7eyXzSZkJri/giphy.gif',
    defaultWeight: 20,
  },

  // זרועות (3)
  {
    id: 'biceps-curl',
    muscle: 'זרועות',
    title: 'כפיפת מרפקים בכבל',
    description: 'כפיפת האמות מעלה כשהמרפקים צמודים יחסית לגוף.',
    gifUrl: 'https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExa3d4Y3h1N2Z0bGZ2Z2J2eG11dG1wM3J4a3h1N2Z0bGZ2Z2J2eCZlcD12MV9naWZzX3NlYXJjaCZjdD1n/3ohzdIuqJoo8QdKlnW/giphy.gif',
    defaultWeight: 15,
  },
  {
    id: 'triceps-pushdown',
    muscle: 'זרועות',
    title: 'פשיטת מרפקים לפנים / חבל',
    description: 'יישור האמות מטה תוך שמירה על מרפקים קבועים במקומם.',
    gifUrl: 'https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExa3d4Y3h1N2Z0bGZ2Z2J2eG11dG1wM3J4a3h1N2Z0bGZ2Z2J2eCZlcD12MV9naWZzX3NlYXJjaCZjdD1n/l3q2K5jinAlChoCLS/giphy.gif',
    defaultWeight: 20,
  },
  {
    id: 'overhead-triceps',
    muscle: 'זרועות',
    title: 'פשיטת מרפקים מעל הראש בכבל',
    description: 'יישור הידיים מעלה למתיחה והפעלה של היד האחורית.',
    gifUrl: 'https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExa3d4Y3h1N2Z0bGZ2Z2J2eG11dG1wM3J4a3h1N2Z0bGZ2Z2J2eCZlcD12MV9naWZzX3NlYXJjaCZjdD1n/26BRv0ThflsHCqDrG/giphy.gif',
    defaultWeight: 15,
  },

  // רגליים (3)
  {
    id: 'leg-press',
    muscle: 'רגליים',
    title: 'לחיצת רגליים במכונה',
    description: 'דחיפת המשטח עם כף הרגל תוך שמירה על גב תחתון צמוד.',
    gifUrl: 'https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExa3d4Y3h1N2Z0bGZ2Z2J2eG11dG1wM3J4a3h1N2Z0bGZ2Z2J2eCZlcD12MV9naWZzX3NlYXJjaCZjdD1n/l0amJz51GqLpbb7h6/giphy.gif',
    defaultWeight: 50,
  },
  {
    id: 'leg-extension',
    muscle: 'רגליים',
    title: 'פשיטת ברכיים בישיבה',
    description: 'יישור הרגליים קדימה לעבודה ממוקדת על הארבע-ראשי.',
    gifUrl: 'https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExa3d4Y3h1N2Z0bGZ2Z2J2eG11dG1wM3J4a3h1N2Z0bGZ2Z2J2eCZlcD12MV9naWZzX3NlYXJjaCZjdD1n/xT9IgzoKnw8mISR8bu/giphy.gif',
    defaultWeight: 30,
  },
  {
    id: 'leg-curl',
    muscle: 'רגליים',
    title: 'כפיפת ברכיים / ירך אחורית',
    description: 'כפיפת הרגליים לאחור בשליטה מלאה להפעלת הירך האחורית.',
    gifUrl: 'https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExa3d4Y3h1N2Z0bGZ2Z2J2eG11dG1wM3J4a3h1N2Z0bGZ2Z2J2eCZlcD12MV9naWZzX3NlYXJjaCZjdD1n/3o7abKhOpu0NwenH3O/giphy.gif',
    defaultWeight: 25,
  },

  // בטן וליבה (3)
  {
    id: 'cable-crunch',
    muscle: 'בטן וליבה',
    title: 'כפיפת בטן בכבל עליון',
    description: 'כפיפת הגו מטה בעזרת שרירי הבטן תוך קיבוע האגן.',
    gifUrl: 'https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExa3d4Y3h1N2Z0bGZ2Z2J2eG11dG1wM3J4a3h1N2Z0bGZ2Z2J2eCZlcD12MV9naWZzX3NlYXJjaCZjdD1n/111ebonMs90YLu/giphy.gif',
    defaultWeight: 25,
  },
  {
    id: 'woodchopper',
    muscle: 'בטן וליבה',
    title: 'רוטציה / Woodchopper בכבל',
    description: 'סיבוב מבוקר של פלג הגוף העליון להפעלת האלכסונים.',
    gifUrl: 'https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExa3d4Y3h1N2Z0bGZ2Z2J2eG11dG1wM3J4a3h1N2Z0bGZ2Z2J2eCZlcD12MV9naWZzX3NlYXJjaCZjdD1n/l0MYC0LajbaPoEADu/giphy.gif',
    defaultWeight: 15,
  },
  {
    id: 'anti-rotation-press',
    muscle: 'בטן וליבה',
    title: 'לחיצה אנטי-רוטציה (Pallof Press)',
    description: 'הרחקת הידיים לפנים מול התנגדות הכבל תוך ייצוב הליבה.',
    gifUrl: 'https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExa3d4Y3h1N2Z0bGZ2Z2J2eG11dG1wM3J4a3h1N2Z0bGZ2Z2J2eCZlcD12MV9naWZzX3NlYXJjaCZjdD1n/26ufdipQqU2lhNA4g/giphy.gif',
    defaultWeight: 15,
  },
];

function loadInitialState() {
  const weights = {};
  for (const ex of INITIAL_EXERCISES) {
    weights[ex.id] = ex.defaultWeight;
  }

  const defaultPrograms = [
    {
      id: 'prog-full-body',
      name: 'אימון גוף מלא בסיסי',
      exerciseIds: ['leg-press', 'chest-press', 'lat-pulldown', 'shoulder-press', 'cable-crunch'],
    },
    {
      id: 'prog-upper',
      name: 'פלג גוף עליון',
      exerciseIds: ['chest-press', 'seated-row', 'lateral-raise', 'biceps-curl', 'triceps-pushdown'],
    },
  ];

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { weights, programs: defaultPrograms };
    }
    const parsed = JSON.parse(raw);
    return {
      weights: { ...weights, ...(parsed.weights || {}) },
      programs: Array.isArray(parsed.programs) && parsed.programs.length > 0
        ? parsed.programs
        : defaultPrograms,
    };
  } catch {
    return { weights, programs: defaultPrograms };
  }
}

export default function App() {
  const initial = useMemo(() => loadInitialState(), []);
  const [weights, setWeights] = useState(initial.weights);
  const [programs, setPrograms] = useState(initial.programs);

  // 'home' | 'workout' | 'programs'
  const [screen, setScreen] = useState('home');
  const [selectedMuscle, setSelectedMuscle] = useState(MUSCLE_GROUPS[0]);
  const [activeProgramId, setActiveProgramId] = useState(null);
  const [exerciseQueue, setExerciseQueue] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [completedIds, setCompletedIds] = useState([]);

  // יצירת תוכנית חדשה
  const [newProgramName, setNewProgramName] = useState('');
  const [newProgramIds, setNewProgramIds] = useState(['chest-press', 'lat-pulldown']);

  const containerRef = useRef(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ weights, programs }));
    } catch {
      // התעלמות משגיאת אחסון אם קיימת
    }
  }, [weights, programs]);

  const filteredExercises = useMemo(
    () => INITIAL_EXERCISES.filter((ex) => ex.muscle === selectedMuscle),
    [selectedMuscle]
  );

  const currentExercise = exerciseQueue[currentIndex] || null;
  const currentWeight = currentExercise ? (weights[currentExercise.id] ?? currentExercise.defaultWeight) : 0;

  const startSingleExercise = (exercise) => {
    setActiveProgramId(null);
    setExerciseQueue([exercise]);
    setCurrentIndex(0);
    setCompletedIds([]);
    setScreen('workout');
  };

  const startProgram = (program) => {
    const items = program.exerciseIds
      .map((id) => INITIAL_EXERCISES.find((ex) => ex.id === id))
      .filter(Boolean);
    if (items.length === 0) return;
    setActiveProgramId(program.id);
    setExerciseQueue(items);
    setCurrentIndex(0);
    setCompletedIds([]);
    setScreen('workout');
  };

  const adjustWeight = (exerciseId, delta) => {
    setWeights((prev) => {
      const base = prev[exerciseId] ?? 0;
      const next = Math.max(0, base + delta);
      return { ...prev, [exerciseId]: next };
    });
  };

  const handleFinishExercise = () => {
    if (!currentExercise) return;
    setCompletedIds((prev) => (prev.includes(currentExercise.id) ? prev : [...prev, currentExercise.id]));

    if (currentIndex + 1 < exerciseQueue.length) {
      setCurrentIndex((prev) => prev + 1);
    } else {
      setScreen('home');
    }
  };

  const handleBack = () => {
    if (screen === 'workout') {
      if (currentIndex > 0) {
        setCurrentIndex((prev) => prev - 1);
      } else {
        setScreen('home');
      }
    } else if (screen === 'programs') {
      setScreen('home');
    }
  };

  // ניווט חצים לשלט TV / מקלדת
  const handleKeyDown = (e) => {
    const key = e.key;
    if (
      key === 'ArrowUp' ||
      key === 'ArrowDown' ||
      key === 'ArrowLeft' ||
      key === 'ArrowRight'
    ) {
      const root = containerRef.current;
      if (!root) return;
      const focusables = Array.from(
        root.querySelectorAll('button:not([disabled]), [tabindex="0"]')
      );
      if (focusables.length === 0) return;

      const activeIndex = focusables.indexOf(document.activeElement);
      if (activeIndex === -1) {
        e.preventDefault();
        focusables[0].focus();
        return;
      }

      // ב-RTL: חץ שמאלה מתקדם קדימה וחץ ימינה חוזר אחורה; למעלה/למטה מדלגים בקפיצות
      let nextIndex = activeIndex;
      if (key === 'ArrowLeft') {
        nextIndex = (activeIndex + 1) % focusables.length;
      } else if (key === 'ArrowRight') {
        nextIndex = (activeIndex - 1 + focusables.length) % focusables.length;
      } else if (key === 'ArrowDown') {
        nextIndex = Math.min(focusables.length - 1, activeIndex + 3);
      } else if (key === 'ArrowUp') {
        nextIndex = Math.max(0, activeIndex - 3);
      }

      if (nextIndex !== activeIndex) {
        e.preventDefault();
        focusables[nextIndex].focus();
        focusables[nextIndex].scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }
    } else if (key === 'Escape') {
      if (screen !== 'home') {
        e.preventDefault();
        handleBack();
      }
    }
  };

  const toggleExerciseInNewProgram = (id) => {
    setNewProgramIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSaveProgram = (e) => {
    e.preventDefault();
    const trimmed = newProgramName.trim();
    if (!trimmed || newProgramIds.length === 0) return;
    const created = {
      id: `prog-${Date.now()}`,
      name: trimmed,
      exerciseIds: newProgramIds,
    };
    setPrograms((prev) => [created, ...prev]);
    setNewProgramName('');
  };

  return (
    <div
      ref={containerRef}
      onKeyDown={handleKeyDown}
      style={{
        minHeight: '100vh',
        padding: '28px 36px',
        maxWidth: '1320px',
        margin: '0 auto',
      }}
    >
      {/* תפריט עליון */}
      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '16px',
          marginBottom: '28px',
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => setScreen('home')}
            style={{
              padding: '14px 24px',
              fontSize: '20px',
              fontWeight: 700,
              borderRadius: '14px',
              border: 'none',
              cursor: 'pointer',
              backgroundColor: screen === 'home' ? '#0284c7' : '#1e293b',
              color: '#ffffff',
            }}
          >
            תרגילים לפי שריר
          </button>

          <button
            type="button"
            onClick={() => setScreen('programs')}
            style={{
              padding: '14px 24px',
              fontSize: '20px',
              fontWeight: 700,
              borderRadius: '14px',
              border: 'none',
              cursor: 'pointer',
              backgroundColor: screen === 'programs' ? '#0284c7' : '#1e293b',
              color: '#ffffff',
            }}
          >
            התוכניות שלי ({programs.length})
          </button>

          {screen !== 'home' && (
            <button
              type="button"
              onClick={handleBack}
              style={{
                padding: '14px 22px',
                fontSize: '20px',
                fontWeight: 700,
                borderRadius: '14px',
                border: '2px solid #475569',
                cursor: 'pointer',
                backgroundColor: '#0f172a',
                color: '#e2e8f0',
              }}
            >
              ← חזרה
            </button>
          )}
        </div>

        <div style={{ fontSize: '18px', color: '#94a3b8' }}>
          חצים לניווט • אישור לבחירה • חזרה למסך קודם
        </div>
      </header>

      {/* מסך ראשי: קבוצות שרירים ותרגילים */}
      {screen === 'home' && (
        <main>
          <section
            aria-label="קבוצות שרירים"
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
              gap: '14px',
              marginBottom: '28px',
            }}
          >
            {MUSCLE_GROUPS.map((muscle) => {
              const active = muscle === selectedMuscle;
              return (
                <button
                  key={muscle}
                  type="button"
                  onClick={() => setSelectedMuscle(muscle)}
                  style={{
                    padding: '18px 16px',
                    fontSize: '22px',
                    fontWeight: 700,
                    borderRadius: '16px',
                    border: active ? '2px solid #38bdf8' : '2px solid #334155',
                    backgroundColor: active ? '#0369a1' : '#1e293b',
                    color: '#ffffff',
                    cursor: 'pointer',
                  }}
                >
                  {muscle}
                </button>
              );
            })}
          </section>

          <section
            aria-label={`תרגילים עבור ${selectedMuscle}`}
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
              gap: '20px',
            }}
          >
            {filteredExercises.map((ex) => {
              const w = weights[ex.id] ?? ex.defaultWeight;
              return (
                <button
                  key={ex.id}
                  type="button"
                  onClick={() => startSingleExercise(ex)}
                  style={{
                    textAlign: 'right',
                    padding: '24px',
                    borderRadius: '18px',
                    border: '2px solid #334155',
                    backgroundColor: '#1e293b',
                    color: '#f8fafc',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: '14px',
                  }}
                >
                  <div>
                    <div style={{ fontSize: '16px', color: '#38bdf8', marginBottom: '6px' }}>
                      {ex.muscle}
                    </div>
                    <div style={{ fontSize: '24px', fontWeight: 700, marginBottom: '8px' }}>
                      {ex.title}
                    </div>
                    <div style={{ fontSize: '18px', color: '#cbd5e1', lineHeight: 1.45 }}>
                      {ex.description}
                    </div>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      paddingTop: '12px',
                      borderTop: '1px solid #334155',
                      fontSize: '20px',
                      fontWeight: 700,
                    }}
                  >
                    <span>משקל שמור: {w} ק״ג</span>
                    <span style={{ color: '#4ade80' }}>התחל ←</span>
                  </div>
                </button>
              );
            })}
          </section>
        </main>
      )}

      {/* מסך אימון פעיל */}
      {screen === 'workout' && currentExercise && (
        <main
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
            gap: '28px',
            alignItems: 'center',
          }}
        >
          {/* תצוגת GIF */}
          <div
            style={{
              backgroundColor: '#1e293b',
              borderRadius: '20px',
              padding: '20px',
              border: '2px solid #334155',
              textAlign: 'center',
            }}
          >
            <img
              src={currentExercise.gifUrl}
              alt={currentExercise.title}
              style={{
                width: '100%',
                maxHeight: '420px',
                objectFit: 'contain',
                borderRadius: '14px',
                backgroundColor: '#0f172a',
              }}
            />
          </div>

          {/* פרטי תרגיל, משקל 5 ק"ג וסיום */}
          <div
            style={{
              backgroundColor: '#1e293b',
              borderRadius: '20px',
              padding: '28px',
              border: '2px solid #334155',
              display: 'flex',
              flexDirection: 'column',
              gap: '22px',
            }}
          >
            <div>
              <div style={{ fontSize: '18px', color: '#38bdf8', marginBottom: '6px' }}>
                תרגיל {currentIndex + 1} מתוך {exerciseQueue.length} • {currentExercise.muscle}
                {activeProgramId ? ' • מתוך תוכנית' : ''}
              </div>
              <h1 style={{ margin: '0 0 10px 0', fontSize: '34px' }}>
                {currentExercise.title}
              </h1>
              <p style={{ margin: 0, fontSize: '21px', color: '#cbd5e1', lineHeight: 1.5 }}>
                {currentExercise.description}
              </p>
            </div>

            {/* בחירת משקל בקפיצות של 5 ק"ג */}
            <div
              style={{
                backgroundColor: '#0f172a',
                borderRadius: '16px',
                padding: '20px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '16px',
              }}
            >
              <button
                type="button"
                onClick={() => adjustWeight(currentExercise.id, -5)}
                style={{
                  width: '76px',
                  height: '76px',
                  fontSize: '36px',
                  fontWeight: 700,
                  borderRadius: '16px',
                  border: '2px solid #475569',
                  backgroundColor: '#1e293b',
                  color: '#ffffff',
                  cursor: 'pointer',
                }}
              >
                -5
              </button>

              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '17px', color: '#94a3b8' }}>משקל נוכחי</div>
                <div style={{ fontSize: '42px', fontWeight: 800, color: '#38bdf8' }}>
                  {currentWeight} ק״ג
                </div>
              </div>

              <button
                type="button"
                onClick={() => adjustWeight(currentExercise.id, 5)}
                style={{
                  width: '76px',
                  height: '76px',
                  fontSize: '36px',
                  fontWeight: 700,
                  borderRadius: '16px',
                  border: '2px solid #475569',
                  backgroundColor: '#1e293b',
                  color: '#ffffff',
                  cursor: 'pointer',
                }}
              >
                +5
              </button>
            </div>

            {/* כפתור סיום */}
            <button
              type="button"
              onClick={handleFinishExercise}
              style={{
                padding: '22px',
                fontSize: '26px',
                fontWeight: 800,
                borderRadius: '16px',
                border: 'none',
                backgroundColor: '#16a34a',
                color: '#ffffff',
                cursor: 'pointer',
              }}
            >
              {currentIndex + 1 < exerciseQueue.length ? 'סיום ועבור לתרגיל הבא →' : 'סיום אימון'}
            </button>

            <div style={{ fontSize: '17px', color: '#94a3b8' }}>
              הושלמו באימון הנוכחי: {completedIds.length} מתוך {exerciseQueue.length}
            </div>
          </div>
        </main>
      )}

      {/* מסך תוכניות מותאמות אישית */}
      {screen === 'programs' && (
        <main
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
            gap: '24px',
          }}
        >
          {/* תוכניות שמורות */}
          <section
            style={{
              backgroundColor: '#1e293b',
              borderRadius: '18px',
              padding: '24px',
              border: '2px solid #334155',
            }}
          >
            <h2 style={{ marginTop: 0, fontSize: '26px' }}>תוכניות שמורות</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {programs.map((prog) => (
                <button
                  key={prog.id}
                  type="button"
                  onClick={() => startProgram(prog)}
                  style={{
                    textAlign: 'right',
                    padding: '18px 20px',
                    borderRadius: '14px',
                    border: '2px solid #475569',
                    backgroundColor: '#0f172a',
                    color: '#f8fafc',
                    cursor: 'pointer',
                  }}
                >
                  <div style={{ fontSize: '22px', fontWeight: 700, marginBottom: '6px' }}>
                    {prog.name}
                  </div>
                  <div style={{ fontSize: '17px', color: '#94a3b8' }}>
                    {prog.exerciseIds.length} תרגילים • לחץ להפעלה
                  </div>
                </button>
              ))}
            </div>
          </section>

          {/* יצירת תוכנית חדשה */}
          <form
            onSubmit={handleSaveProgram}
            style={{
              backgroundColor: '#1e293b',
              borderRadius: '18px',
              padding: '24px',
              border: '2px solid #334155',
              display: 'flex',
              flexDirection: 'column',
              gap: '16px',
            }}
          >
            <h2 style={{ margin: 0, fontSize: '26px' }}>יצירת תוכנית חדשה</h2>

            <label style={{ fontSize: '19px', fontWeight: 700 }}>
              שם התוכנית:
              <input
                type="text"
                value={newProgramName}
                onChange={(e) => setNewProgramName(e.target.value)}
                placeholder="למשל: אימון כוח מהיר"
                style={{
                  display: 'block',
                  width: '100%',
                  marginTop: '8px',
                  padding: '14px',
                  fontSize: '20px',
                  borderRadius: '12px',
                  border: '2px solid #475569',
                  backgroundColor: '#0f172a',
                  color: '#ffffff',
                }}
              />
            </label>

            <div style={{ fontSize: '19px', fontWeight: 700 }}>בחר תרגילים:</div>
            <div
              style={{
                maxHeight: '280px',
                overflowY: 'auto',
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                gap: '10px',
              }}
            >
              {INITIAL_EXERCISES.map((ex) => {
                const checked = newProgramIds.includes(ex.id);
                return (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => toggleExerciseInNewProgram(ex.id)}
                    style={{
                      textAlign: 'right',
                      padding: '12px 14px',
                      borderRadius: '12px',
                      border: checked ? '2px solid #38bdf8' : '1px solid #475569',
                      backgroundColor: checked ? '#0369a1' : '#0f172a',
                      color: '#ffffff',
                      fontSize: '17px',
                      cursor: 'pointer',
                    }}
                  >
                    {checked ? '✓ ' : '+ '}
                    {ex.title}
                  </button>
                );
              })}
            </div>

            <button
              type="submit"
              style={{
                padding: '16px',
                fontSize: '21px',
                fontWeight: 700,
                borderRadius: '14px',
                border: 'none',
                backgroundColor: '#0284c7',
                color: '#ffffff',
                cursor: 'pointer',
              }}
            >
              שמור תוכנית
            </button>
          </form>
        </main>
      )}
    </div>
  );
}
