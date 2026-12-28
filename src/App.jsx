import React, { useEffect, useRef, useState } from 'react';
import Header from './components/Header.jsx';
import { MUSCLE_GROUPS, findExercise } from './data/exercises.js';
import { loadState, saveState } from './data/storage.js';
import { useTvNavigation } from './hooks/useTvNavigation.js';
import ExercisesScreen from './screens/ExercisesScreen.jsx';
import ProgramsScreen from './screens/ProgramsScreen.jsx';
import SummaryScreen from './screens/SummaryScreen.jsx';
import WorkoutScreen from './screens/WorkoutScreen.jsx';

const EMPTY_DRAFT = { id: null, name: '', exerciseIds: [] };

// כמה לחיצות "חזרה" יש מהמסך הנוכחי עד רשימת התוכניות, שהיא המסך הראשי
function getDepth({ screen, workout, summary, managing, managingExercises, formOpen }) {
  const programsDepth = Number(managing) + Number(formOpen);
  const depthOf = (name) => (name === 'exercises' ? programsDepth + 1 : programsDepth);

  if (screen === 'workout') return depthOf(workout.returnTo) + 1 + workout.index;
  if (screen === 'summary') return depthOf(summary.returnTo) + 1;
  if (screen === 'exercises') return depthOf(screen) + Number(managingExercises);
  return depthOf(screen);
}

export default function App() {
  const [initial] = useState(loadState);
  const [weights, setWeights] = useState(initial.weights);
  const [programs, setPrograms] = useState(initial.programs);
  const [hidden, setHidden] = useState(initial.hidden);

  // 'programs' | 'exercises' | 'workout' | 'summary'
  const [screen, setScreen] = useState('programs');
  const [filter, setFilter] = useState({ muscle: MUSCLE_GROUPS[0].id, equipment: 'all' });
  const [lastExerciseId, setLastExerciseId] = useState(null);
  // האימון נשמר גם כשעוברים למסך אחר, כדי שאפשר יהיה להמשיך אותו
  const [workout, setWorkout] = useState(null);
  const [summary, setSummary] = useState(null);
  const [selectedProgramId, setSelectedProgramId] = useState(null);
  // הטיוטה נשמרת גם כשהטופס נסגר ב"חזרה", כדי שלא תאבד בטעות
  const [draft, setDraft] = useState(EMPTY_DRAFT);
  const [formOpen, setFormOpen] = useState(false);
  // מצב עריכה ברשימת התוכניות: מציג עריכה ומחיקה במקום התחלת אימון
  const [managingPrograms, setManagingPrograms] = useState(false);
  // מצב התאמה במסך התרגילים: כיבוי והפעלה של ציוד ותרגילים
  const [managingExercises, setManagingExercises] = useState(false);

  const rootRef = useRef(null);

  useEffect(() => {
    saveState({ weights, programs, hidden });
  }, [weights, programs, hidden]);

  const isVisible = (exercise) =>
    !hidden.equipment.includes(exercise.equipment) && !hidden.exercises.includes(exercise.id);

  // kind: 'equipment' | 'exercises'
  const toggleHidden = (kind, id) => {
    setHidden((prev) => ({
      ...prev,
      [kind]: prev[kind].includes(id)
        ? prev[kind].filter((item) => item !== id)
        : [...prev[kind], id],
    }));
  };

  const startWorkout = (ids, returnTo, programName = '') => {
    const exerciseIds = ids.filter((id) => {
      const exercise = findExercise(id);
      return exercise && isVisible(exercise);
    });
    if (exerciseIds.length === 0) return;
    setWorkout({ exerciseIds, index: 0, completedIds: [], programName, returnTo });
    setScreen('workout');
  };

  const adjustWeight = (id, delta) => {
    setWeights((prev) => ({ ...prev, [id]: Math.max(0, prev[id] + delta) }));
  };

  const finishExercise = () => {
    const id = workout.exerciseIds[workout.index];
    const completedIds = workout.completedIds.includes(id)
      ? workout.completedIds
      : [...workout.completedIds, id];

    if (workout.index + 1 < workout.exerciseIds.length) {
      setWorkout({ ...workout, completedIds, index: workout.index + 1 });
    } else {
      setSummary({
        completedIds,
        programName: workout.programName,
        returnTo: workout.returnTo,
      });
      setWorkout(null);
      setScreen('summary');
    }
  };

  const endWorkout = () => {
    setWorkout(null);
    setScreen('programs');
  };

  const navigate = (target) => {
    setManagingPrograms(false);
    setManagingExercises(false);
    setScreen(target);
  };

  const goBack = () => {
    if (screen === 'programs' && formOpen) {
      setFormOpen(false);
    } else if (screen === 'programs') {
      setManagingPrograms(false);
    } else if (screen === 'workout' && workout.index > 0) {
      setWorkout({ ...workout, index: workout.index - 1 });
    } else if (screen === 'workout') {
      setScreen(workout.returnTo);
    } else if (screen === 'exercises' && managingExercises) {
      setManagingExercises(false);
    } else if (screen === 'summary') {
      setScreen(summary.returnTo);
    } else {
      setScreen('programs');
    }
  };

  const openForm = (nextDraft) => {
    setDraft(nextDraft);
    setFormOpen(true);
  };

  const closeForm = () => {
    setDraft(EMPTY_DRAFT);
    setFormOpen(false);
  };

  const saveProgram = (saved) => {
    const program = { ...saved, id: saved.id ?? `prog-${Date.now()}` };
    setPrograms((prev) =>
      saved.id
        ? prev.map((item) => (item.id === program.id ? program : item))
        : [program, ...prev]
    );
    setSelectedProgramId(program.id);
    closeForm();
  };

  const deleteProgram = (id) => {
    setPrograms((prev) => prev.filter((item) => item.id !== id));
    if (draft.id === id) closeForm();
    if (programs.length === 1) setManagingPrograms(false);
  };

  const depth = getDepth({
    screen,
    workout,
    summary,
    managing: managingPrograms,
    managingExercises,
    formOpen,
  });
  const view = screen === 'programs' && formOpen ? `form:${draft.id}` : screen;
  useTvNavigation({ rootRef, view, depth, onBack: goBack });

  return (
    <div ref={rootRef} className="app">
      <Header
        screen={screen}
        programCount={programs.length}
        canGoBack={depth > 0}
        canResume={Boolean(workout) && screen !== 'workout'}
        onNavigate={navigate}
        onBack={goBack}
      />

      {screen === 'exercises' && (
        <ExercisesScreen
          weights={weights}
          filter={filter}
          onFilterChange={setFilter}
          lastExerciseId={lastExerciseId}
          hidden={hidden}
          isVisible={isVisible}
          onToggleHidden={toggleHidden}
          managing={managingExercises}
          onManagingChange={setManagingExercises}
          onStartExercise={(id) => {
            setLastExerciseId(id);
            startWorkout([id], 'exercises');
          }}
        />
      )}

      {screen === 'workout' && (
        <WorkoutScreen
          workout={workout}
          weights={weights}
          onAdjustWeight={adjustWeight}
          onFinishExercise={finishExercise}
          onEndWorkout={endWorkout}
        />
      )}

      {screen === 'summary' && (
        <SummaryScreen summary={summary} weights={weights} onClose={goBack} />
      )}

      {screen === 'programs' && (
        <ProgramsScreen
          programs={programs}
          weights={weights}
          isVisible={isVisible}
          selectedId={selectedProgramId}
          onSelect={(id) => {
            setSelectedProgramId(id);
            setFormOpen(false);
          }}
          draft={draft}
          formOpen={formOpen}
          managing={managingPrograms}
          onManagingChange={setManagingPrograms}
          onDraftChange={setDraft}
          onStart={(program) => {
            setSelectedProgramId(program.id);
            startWorkout(program.exerciseIds, 'programs', program.name);
          }}
          onCreate={() => openForm(draft.id ? EMPTY_DRAFT : draft)}
          onSave={saveProgram}
          onEdit={openForm}
          onCancelForm={closeForm}
          onDelete={deleteProgram}
        />
      )}
    </div>
  );
}
