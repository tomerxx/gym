import React, { useEffect, useRef, useState } from 'react';
import { useCloudSync } from './cloud/useCloudSync.js';
import { BroadcastBar } from './components/Broadcast.jsx';
import Header from './components/Header.jsx';
import MobileHeader from './components/MobileHeader.jsx';
import RepFollow from './components/RepFollow.jsx';
import { MUSCLE_GROUPS, findExercise } from './data/exercises.js';
import {
  activeTab,
  knownScreen,
  loadNewInterface,
  parentOf,
  saveNewInterface,
} from './data/interface.js';
import { loadState, saveState } from './data/storage.js';
import { MAIN_USER_ID, createUser, formatWeights, loadUsers, saveUsers } from './data/users.js';
import { logWorkout } from './data/workoutLog.js';
import { useBroadcast } from './hooks/useBroadcast.js';
import { useIsMobile } from './hooks/useIsMobile.js';
import { useBackgroundMusic } from './hooks/useBackgroundMusic.js';
import { useRadio } from './hooks/useRadio.js';
import { IS_COMPUTER } from './data/device.js';
import { useTvNavigation } from './hooks/useTvNavigation.js';
import DanceInvite from './dance/DanceInvite.jsx';
import AccountScreen from './screens/AccountScreen.jsx';
import AerobicScreen from './screens/AerobicScreen.jsx';
import BodyMapScreen from './screens/BodyMapScreen.jsx';
import CreateScreen from './screens/CreateScreen.jsx';
import ExercisesScreen from './screens/ExercisesScreen.jsx';
import HomeScreen from './screens/HomeScreen.jsx';
import MoreScreen from './screens/MoreScreen.jsx';
import MusicScreen from './screens/MusicScreen.jsx';
import ProgramEditorScreen from './screens/ProgramEditorScreen.jsx';
import ProgramsScreen from './screens/ProgramsScreen.jsx';
import SensorsScreen from './screens/SensorsScreen.jsx';
import SettingsScreen from './screens/SettingsScreen.jsx';
import SummaryScreen from './screens/SummaryScreen.jsx';
import TraineesScreen from './screens/TraineesScreen.jsx';
import UsersScreen from './screens/UsersScreen.jsx';
import WorkoutScreen from './screens/WorkoutScreen.jsx';
import { OFFER_MAX_AGE_MS } from './motion/connection.js';
import {
  DANCE_REQUEST,
  REPS_REQUEST,
  clearRequest,
  sendRequest,
  usePhoneRequest,
} from './motion/phoneRequest.js';
import { useMotionReceiver } from './motion/useMotionReceiver.js';
import { useMotionSender } from './motion/useMotionSender.js';
import './styles/mobile.css';

// המסכים של התפריט הראשי
const TABS = ['programs', 'exercises', 'aerobic', 'body', 'trainees', 'music', 'sensors', 'account', 'settings'];

const EMPTY_DRAFT = { id: null, name: '', exerciseIds: [] };

// כמה לחיצות "חזרה" יש מהמסך הנוכחי עד המסך הראשי
function getDepth({
  screen,
  workout,
  pendingWorkout,
  summary,
  editorReturnTo,
  managing,
  managingExercises,
  newInterface,
}) {
  const inMore = newInterface ? 2 : 1;
  const depths = {
    home: 0,
    more: 1,
    create: 2,
    programs: Number(newInterface) + Number(managing),
    exercises: inMore + Number(managingExercises),
    aerobic: 1,
    body: 1,
    trainees: inMore,
    music: inMore,
    sensors: inMore,
    account: inMore,
    settings: inMore,
  };

  if (screen === 'workout') return depths[workout.returnTo] + 1 + workout.index;
  if (screen === 'users') return depths[pendingWorkout.returnTo] + 1;
  if (screen === 'summary') return depths[summary.returnTo] + 1;
  if (screen === 'editor') return depths[editorReturnTo] + 1;
  return depths[screen];
}

export default function App() {
  const [initial] = useState(loadState);
  const [initialUsers] = useState(() => loadUsers(initial.weights));
  const [users, setUsers] = useState(initialUsers.users);
  // המשקלים של כל מתאמן: { [userId]: { [exerciseId]: משקל } }
  const [weights, setWeights] = useState(initialUsers.weights);
  // מי מופיע במסך התחלת האימון. מסמנים במסך המתאמנים
  const [listedIds, setListedIds] = useState(initialUsers.listedIds);
  // מי מהם מתאמן. הבחירה נשמרת לאימון הבא
  const [activeIds, setActiveIds] = useState(initialUsers.activeIds);
  const [programs, setPrograms] = useState(initial.programs);
  const [favoriteIds, setFavoriteIds] = useState(initial.favoriteIds);
  // הקטגוריה הפתוחה בתוכניות השמורות
  const [categoryId, setCategoryId] = useState('all');
  const [hidden, setHidden] = useState(initial.hidden);

  const [newInterface, setNewInterface] = useState(loadNewInterface);
  const homeScreen = newInterface ? 'home' : 'programs';
  // 'programs' | 'exercises' | 'aerobic' | 'body' | 'trainees' | 'music' | 'sensors' | 'account' | 'settings'
  // | 'editor' | 'users' | 'workout' | 'summary', ובממשק החדש גם 'home' | 'more' | 'create'
  const [openScreen, setScreen] = useState(homeScreen);
  const screen = knownScreen(openScreen, newInterface);
  // המסך האחרון שנפתח מתוך "עוד", כדי שהפוקוס יחזור אליו
  const [lastMoreId, setLastMoreId] = useState(null);
  const [filter, setFilter] = useState({ muscle: MUSCLE_GROUPS[0].id, equipment: 'all' });
  const [lastExerciseId, setLastExerciseId] = useState(null);
  // תרגילים שנבחרו לאימון מהיר, לפי סדר הבחירה
  const [quickIds, setQuickIds] = useState([]);
  // האזורים שסומנו במפת הגוף
  const [bodyRegionIds, setBodyRegionIds] = useState([]);
  // האימון נשמר גם כשעוברים למסך אחר, כדי שאפשר יהיה להמשיך אותו
  const [workout, setWorkout] = useState(null);
  // אימון שמחכה לבחירת המתאמנים
  const [pendingWorkout, setPendingWorkout] = useState(null);
  const [summary, setSummary] = useState(null);
  // תרגילים שמדלגים עליהם באימון הקרוב: { [programId]: [exerciseId] }. התוכנית עצמה לא משתנה
  const [skipped, setSkipped] = useState({});
  const [selectedProgramId, setSelectedProgramId] = useState(null);
  // התרגיל שנפתח מתוך תוכנית, כדי שהפוקוס יחזור אליו
  const [openedExerciseId, setOpenedExerciseId] = useState(null);
  // הטיוטה נשמרת גם כשהעורך נסגר ב"חזרה", כדי שלא תאבד בטעות
  const [draft, setDraft] = useState(EMPTY_DRAFT);
  const [editorReturnTo, setEditorReturnTo] = useState('programs');
  // מצב עריכה ברשימת התוכניות: מציג עריכה ומחיקה במקום התחלת אימון
  const [managingPrograms, setManagingPrograms] = useState(false);
  // מצב התאמה במסך התרגילים: כיבוי והפעלה של ציוד ותרגילים
  const [managingExercises, setManagingExercises] = useState(false);

  const rootRef = useRef(null);
  const mobile = useIsMobile();

  useEffect(() => {
    // הגרסה נשמרת כפי שנטענה, כדי שלשונית ישנה לא תסמן שהתוכניות המוכנות כבר נוספו
    saveState({
      starterVersion: initial.starterVersion,
      weights: weights[MAIN_USER_ID],
      programs,
      favoriteIds,
      hidden,
    });
  }, [initial, weights, programs, favoriteIds, hidden]);

  useEffect(() => {
    saveUsers({ users, listedIds, activeIds, weights });
  }, [users, listedIds, activeIds, weights]);

  // נתונים שהגיעו מהחשבון. מתאמן שנמחק במכשיר אחר יוצא גם מהאימון שבאמצע
  const applyCloudData = (data) => {
    const keepUsers = (ids, fallback) => {
      const rest = ids.filter((id) => data.users.some((user) => user.id === id));
      return rest.length > 0 ? rest : fallback;
    };
    const active = activeIds.filter((id) => data.listedIds.includes(id));
    setPrograms(data.programs);
    setFavoriteIds(data.favoriteIds);
    setHidden(data.hidden);
    setUsers(data.users);
    setWeights(data.weights);
    setListedIds(data.listedIds);
    setActiveIds(active.length > 0 ? active : data.listedIds);
    setWorkout((prev) => prev && { ...prev, userIds: keepUsers(prev.userIds, [MAIN_USER_ID]) });
    setSummary((prev) => prev && { ...prev, userIds: keepUsers(prev.userIds, [MAIN_USER_ID]) });
  };

  // בזמן שידור המוזיקה מתנגנת רק בטלוויזיה
  const [musicOnTv, setMusicOnTv] = useState(false);
  const radio = useRadio({ pauseWhenHidden: !mobile && !IS_COMPUTER, muted: musicOnTv });
  useBackgroundMusic(radio, mobile && !musicOnTv);

  // מה שמשודר מהטלפון: הטלוויזיה עוברת למסך שלו, עם אותן בחירות
  const [remoteCount, setRemoteCount] = useState(0);
  const lastRemote = useRef({});

  const applyRemote = (broadcastId, view) => {
    const last = lastRemote.current.broadcastId === broadcastId ? lastRemote.current : {};
    lastRemote.current = { broadcastId, ...view };
    // רק כשהרדיו השתנה בטלפון, כדי שלחיצה אחרת לא תחזיר מוזיקה שנעצרה בטלוויזיה
    if (view.radio && JSON.stringify(view.radio) !== JSON.stringify(last.radio)) {
      radio.applyRemote(view.radio);
    }
    if (!view.screen) return;
    const known = (item) => {
      if (!item) return null;
      const userIds = item.userIds?.filter((id) => users.some((user) => user.id === id));
      return { ...item, ...(userIds && { userIds: userIds.length ? userIds : [MAIN_USER_ID] }) };
    };
    // אימון שהתחיל בטלוויזיה נשאר בה, כל עוד לא נפתח אימון בטלפון
    if (view.workout || last.workout) setWorkout(known(view.workout));
    setPendingWorkout(view.pendingWorkout);
    setSummary(known(view.summary));
    setFilter(view.filter);
    setLastExerciseId(view.lastExerciseId);
    setQuickIds(view.quickIds);
    setBodyRegionIds(view.bodyRegionIds);
    setSkipped(view.skipped);
    setCategoryId(view.categoryId);
    setSelectedProgramId(view.selectedProgramId);
    setOpenedExerciseId(view.openedExerciseId);
    setDraft(view.draft);
    setEditorReturnTo(view.editorReturnTo);
    setManagingPrograms(view.managingPrograms);
    setManagingExercises(view.managingExercises);
    const active = view.activeIds.filter((id) => listedIds.includes(id));
    if (active.length > 0 || view.activeIds.length === 0) setActiveIds(active);
    setScreen(view.screen);
    setRemoteCount((count) => count + 1);
  };

  const [broadcasting, setBroadcasting] = useState(false);

  const cloud = useCloudSync({
    data: { programs, favoriteIds, hidden, users, listedIds, weights },
    onApply: applyCloudData,
    onRemote: mobile ? undefined : applyRemote,
    fast: broadcasting,
  });

  // החשבון וההגדרות לא משודרים: הטלוויזיה נשארת במסך שהייתה בו
  const view =
    mobile &&
    JSON.stringify({
      screen: ['account', 'settings'].includes(screen) ? null : screen,
      radio: !radio.idle && {
        stationId: radio.stationId,
        playing: radio.status !== 'paused',
      },
      workout,
      pendingWorkout,
      summary,
      filter,
      lastExerciseId,
      quickIds,
      bodyRegionIds,
      skipped,
      categoryId,
      selectedProgramId,
      openedExerciseId,
      draft,
      editorReturnTo,
      managingPrograms,
      managingExercises,
      activeIds,
    });
  const signedIn = cloud.status !== 'signedOut';
  const motion = useMotionSender(
    cloud.link,
    screen === 'workout' ? workout.exerciseIds[workout.index] : null
  );
  // הטלפון שסופר חזרות עוקב אחרי האימון שבטלוויזיה. end - אין אחרי מה לעקוב
  const getWorkoutState = () => {
    if (screen === 'workout') {
      const { exerciseIds, index } = workout;
      return { exerciseId: exerciseIds[index], index, total: exerciseIds.length };
    }
    const waiting = screen === 'users' || (workout && !['aerobic', 'sensors'].includes(screen));
    return waiting ? { wait: true } : { end: true };
  };
  const subscribeMotion = useMotionReceiver(cloud.link, !mobile, getWorkoutState());
  const usesMotion = screen === 'workout' || screen === 'sensors';
  useEffect(() => {
    if (!usesMotion && motion.mode !== 'follow') motion.stop();
  }, [usesMotion]);

  const broadcast = useBroadcast({
    view: view || null,
    onSend: cloud.sendRemote,
    busy: motion.status === 'on',
  });
  useEffect(() => {
    setBroadcasting(broadcast.status !== 'off');
    setMusicOnTv(broadcast.status === 'on');
  }, [broadcast.status]);

  // טלפון שהפעיל את החיישנים פותח בטלוויזיה את המסך שלהם
  const lastOfferId = useRef(null);
  useEffect(() => {
    if (mobile) return undefined;
    return cloud.link.watch('motionOffer', (offer) => {
      if (!offer?.id || offer.id === lastOfferId.current) return;
      lastOfferId.current = offer.id;
      if (offer.workout || Date.now() - offer.at >= OFFER_MAX_AGE_MS) return;
      setScreen((prev) => (prev === 'aerobic' ? prev : 'sensors'));
    });
  }, [mobile]);

  // בטלוויזיה נכנסו ל"אירובי", ומחכים ללחיצה בטלפון
  const [danceRequest, closeDanceRequest] = usePhoneRequest(
    cloud.link,
    DANCE_REQUEST,
    mobile && signedIn
  );
  const acceptDance = (side) => {
    closeDanceRequest();
    clearRequest(cloud.link, DANCE_REQUEST); // נעלם גם בטלפונים האחרים
    setScreen('sensors');
    motion.start('dance', side);
  };

  // בטלוויזיה מתחילים אימון: בטלפון קופץ חלון, ולחיצה בו מחברת אותו לספירת החזרות
  const canInvite =
    !mobile &&
    ['users', 'workout'].includes(screen) &&
    ['synced', 'syncing'].includes(cloud.status);
  const [phoneLive, setPhoneLive] = useState(false);
  const phoneLiveRef = useRef(false);
  phoneLiveRef.current = phoneLive;
  useEffect(
    () => subscribeMotion((pose) => setPhoneLive(Boolean(pose && (pose.follow || pose.set)))),
    [subscribeMotion]
  );
  useEffect(() => {
    if (!canInvite || phoneLiveRef.current) return undefined;
    sendRequest(cloud.link, REPS_REQUEST).catch(() => {});
    return () => clearRequest(cloud.link, REPS_REQUEST);
  }, [canInvite]);
  const invitePhone = canInvite ? () => sendRequest(cloud.link, REPS_REQUEST) : null;

  const [repsRequest, closeRepsRequest] = usePhoneRequest(
    cloud.link,
    REPS_REQUEST,
    mobile && signedIn
  );
  const following = motion.mode === 'follow' && (motion.status !== 'off' || motion.error);
  // כשהטלפון עצמו משדר את האימון, הספירה מתחילה בכפתור שבמסך האימון
  const repsInvited =
    repsRequest && !danceRequest && motion.status === 'off' && broadcast.status === 'off';
  const acceptReps = () => {
    closeRepsRequest();
    clearRequest(cloud.link, REPS_REQUEST);
    motion.start('follow');
  };

  const getUsers = (ids) => users.filter(({ id }) => ids.includes(id));
  const activeUsers = getUsers(activeIds);
  const getWeightText = (exerciseId) => formatWeights(activeUsers, weights, exerciseId);

  const toggleUser = (id) => {
    setActiveIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // מי שמסומן מצטרף גם לאימון הבא, ומי שהסימון שלו ירד יוצא ממנו
  const toggleListed = (id) => {
    if (listedIds.includes(id)) {
      const listed = listedIds.filter((item) => item !== id);
      const active = activeIds.filter((item) => item !== id);
      setListedIds(listed);
      setActiveIds(active.length > 0 ? active : listed);
    } else {
      setListedIds([...listedIds, id]);
      setActiveIds([...activeIds, id]);
    }
  };

  const addUser = (name) => {
    const { user, weights: userWeights } = createUser(name);
    setUsers((prev) => [...prev, user]);
    setWeights((prev) => ({ ...prev, [user.id]: userWeights }));
    setListedIds((prev) => [...prev, user.id]);
    setActiveIds((prev) => [...prev, user.id]);
  };

  const renameUser = (id, name) => {
    setUsers((prev) => prev.map((user) => (user.id === id ? { ...user, name } : user)));
  };

  const deleteUser = (id) => {
    const withoutUser = (ids) => {
      const rest = ids.filter((item) => item !== id);
      return rest.length > 0 ? rest : [MAIN_USER_ID];
    };
    setUsers((prev) => prev.filter((user) => user.id !== id));
    setWeights(({ [id]: _deleted, ...rest }) => rest);
    const listed = withoutUser(listedIds);
    const active = activeIds.filter((item) => item !== id);
    setListedIds(listed);
    setActiveIds(active.length > 0 ? active : listed);
    // אימון שהתחיל ומחכה להמשך
    setWorkout((prev) => prev && { ...prev, userIds: withoutUser(prev.userIds) });
  };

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

  // בוחרים קודם מי מתאמן. תרגיל בודד מתחיל מיד, עם המתאמנים מהפעם הקודמת
  const startWorkout = (ids, returnTo, programName = '', programId = null) => {
    const visibleIds = ids.filter((id) => {
      const exercise = findExercise(id);
      return exercise && isVisible(exercise);
    });
    const skippedIds = visibleIds.filter((id) => skipped[programId]?.includes(id));
    const exerciseIds = visibleIds.filter((id) => !skippedIds.includes(id));
    if (exerciseIds.length === 0) return;
    setOpenedExerciseId(null);
    const nextWorkout = {
      exerciseIds,
      skippedIds,
      index: 0,
      completedIds: [],
      programId,
      programName,
      returnTo,
    };
    // במסך הראשי החדש מתחילים בלחיצה אחת. עם כמה מתאמנים צריך לבחור מי
    const solo = returnTo === 'home' && listedIds.length === 1;
    if (programName && !solo) {
      setPendingWorkout(nextWorkout);
      setScreen('users');
    } else {
      beginWorkout(nextWorkout, solo ? listedIds : undefined);
    }
  };

  const beginWorkout = (nextWorkout, userIds = activeUsers.map(({ id }) => id)) => {
    setWorkout({ ...nextWorkout, userIds });
    if (nextWorkout.programName && nextWorkout.returnTo === 'exercises') setQuickIds([]);
    setScreen('workout');
  };

  // פתיחת תרגיל אחד מתוך תוכנית. אימון שכבר התחיל נשמר ב-suspended, וחוזרים אליו בסגירה
  const openExercise = (programId, id) => {
    const suspended = workout?.single ? workout.suspended : workout;
    setSelectedProgramId(programId);
    setOpenedExerciseId(id);
    setWorkout({
      exerciseIds: [id],
      index: 0,
      skippedIds: [],
      completedIds: [],
      programName: '',
      returnTo: 'programs',
      single: true,
      userIds: activeUsers.map(({ id }) => id),
      suspended,
    });
    setScreen('workout');
  };

  const adjustWeight = (userId, exerciseId, delta) => {
    setWeights((prev) => ({
      ...prev,
      [userId]: {
        ...prev[userId],
        [exerciseId]: Math.max(0, prev[userId][exerciseId] + delta),
      },
    }));
  };

  const toggleSkip = (programId, id) => {
    setSkipped((prev) => {
      const ids = prev[programId] ?? [];
      return {
        ...prev,
        [programId]: ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id],
      };
    });
  };

  // הדילוגים תקפים לאימון אחד. פתיחת תרגיל בודד היא לא אימון
  const recordWorkout = (completedIds) => {
    if (!workout.programName) return;
    if (completedIds.length > 0) logWorkout({ ...workout, completedIds });
    setSkipped(({ [workout.programId]: _done, ...rest }) => rest);
  };

  const finishExercise = () => {
    const id = workout.exerciseIds[workout.index];
    const completedIds = workout.completedIds.includes(id)
      ? workout.completedIds
      : [...workout.completedIds, id];

    if (workout.index + 1 < workout.exerciseIds.length) {
      setWorkout({ ...workout, completedIds, index: workout.index + 1 });
    } else {
      recordWorkout(completedIds);
      setSummary({
        completedIds,
        skippedIds: workout.skippedIds,
        programName: workout.programName,
        returnTo: workout.returnTo,
        userIds: workout.userIds,
      });
      setWorkout(workout.suspended ?? null);
      setScreen('summary');
    }
  };

  const endWorkout = () => {
    recordWorkout(workout.completedIds);
    setWorkout(null);
    setScreen(homeScreen);
  };

  const navigate = (target) => {
    setOpenedExerciseId(null);
    setManagingPrograms(false);
    setManagingExercises(false);
    setLastMoreId(activeTab(target) === 'more' ? target : null);
    setScreen(target);
  };

  const goBack = () => {
    if (screen === 'programs' && managingPrograms) {
      setManagingPrograms(false);
    } else if (screen === 'workout' && workout.index > 0) {
      setWorkout({ ...workout, index: workout.index - 1 });
    } else if (screen === 'workout') {
      if (workout.single) setWorkout(workout.suspended);
      setScreen(workout.returnTo);
    } else if (screen === 'editor') {
      setScreen(editorReturnTo);
    } else if (screen === 'users') {
      setScreen(pendingWorkout.returnTo);
    } else if (screen === 'exercises' && managingExercises) {
      setManagingExercises(false);
    } else if (screen === 'summary') {
      setScreen(summary.returnTo);
    } else {
      setScreen(parentOf(screen, newInterface));
    }
  };

  const openEditor = (nextDraft, returnTo) => {
    setOpenedExerciseId(null);
    setDraft(nextDraft);
    setEditorReturnTo(returnTo);
    setScreen('editor');
  };

  const cancelEditor = () => {
    setDraft(EMPTY_DRAFT);
    setScreen(editorReturnTo);
  };

  const saveProgram = (saved) => {
    const program = { ...saved, id: saved.id ?? `prog-${Date.now()}` };
    setPrograms((prev) =>
      // תוכנית שנמחקה במכשיר אחר בזמן העריכה נשמרת מחדש
      prev.some((item) => item.id === program.id)
        ? prev.map((item) => (item.id === program.id ? program : item))
        : [program, ...prev]
    );
    setSelectedProgramId(program.id);
    // תוכנית חדשה מופיעה ראשונה ב"אחרונות"
    if (!saved.id) setCategoryId('recent');
    setDraft(EMPTY_DRAFT);
    if (editorReturnTo === 'exercises') setQuickIds([]);
    if (editorReturnTo === 'body') setBodyRegionIds([]);
    setScreen('programs');
  };

  const toggleFavorite = (id) => {
    setFavoriteIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const deleteProgram = (id) => {
    setFavoriteIds((prev) => prev.filter((item) => item !== id));
    setPrograms((prev) => prev.filter((item) => item.id !== id));
    if (draft.id === id) setDraft(EMPTY_DRAFT);
    if (programs.length === 1) setManagingPrograms(false);
  };

  const visibleQuickIds = quickIds.filter((id) => isVisible(findExercise(id)));

  const depth = getDepth({
    screen,
    workout,
    pendingWorkout,
    summary,
    editorReturnTo,
    managing: managingPrograms,
    managingExercises,
    newInterface,
  });
  useTvNavigation({ rootRef, view: screen, depth, onBack: goBack, mobile, remoteCount });

  const ScreenHeader = mobile ? MobileHeader : Header;
  const appClass = [
    'app',
    mobile && 'app--mobile',
    mobile && (newInterface ? activeTab(screen) : TABS.includes(screen)) && 'app--with-nav',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div ref={rootRef} className={appClass}>
      {/* העורך תופס את כל המסך, עם כותרת משלו */}
      {screen !== 'editor' && (
        <ScreenHeader
          newInterface={newInterface}
          screen={screen}
          programCount={programs.length}
          stationId={radio.stationId}
          musicStatus={radio.status}
          onToggleMusic={radio.toggle}
          onChangeStation={radio.changeStation}
          syncStatus={cloud.status}
          broadcast={broadcast}
          canGoBack={depth > 0}
          canResume={Boolean(workout) && screen !== 'workout'}
          onNavigate={navigate}
          onBack={goBack}
        />
      )}

      {screen === 'editor' && broadcast.status !== 'off' && (
        <div className="broadcast-alone">
          <BroadcastBar broadcast={broadcast} />
        </div>
      )}

      {screen === 'exercises' && (
        <ExercisesScreen
          getWeightText={getWeightText}
          filter={filter}
          onFilterChange={setFilter}
          lastExerciseId={lastExerciseId}
          selectedIds={visibleQuickIds}
          onToggleSelected={(id) =>
            setQuickIds((prev) =>
              prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
            )
          }
          onClearSelected={() => setQuickIds([])}
          onStartSelected={() => {
            startWorkout(visibleQuickIds, 'exercises', 'אימון מהיר');
          }}
          onCreateProgram={
            newInterface
              ? null
              : () => openEditor({ ...EMPTY_DRAFT, exerciseIds: visibleQuickIds }, 'exercises')
          }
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

      {screen === 'body' && (
        <BodyMapScreen
          mobile={mobile}
          selectedIds={bodyRegionIds}
          onToggle={(id) =>
            setBodyRegionIds((prev) =>
              prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
            )
          }
          onClear={() => setBodyRegionIds([])}
          onBuild={(program) => openEditor({ ...EMPTY_DRAFT, ...program }, 'body')}
          isVisible={isVisible}
        />
      )}

      {screen === 'editor' && (
        <ProgramEditorScreen
          draft={draft}
          savedName={programs.find((program) => program.id === draft.id)?.name}
          getWeightText={getWeightText}
          isVisible={isVisible}
          onChange={setDraft}
          onSave={saveProgram}
          onCancel={cancelEditor}
          onBack={goBack}
        />
      )}

      {screen === 'trainees' && (
        <TraineesScreen
          users={users}
          listedIds={listedIds}
          onToggle={toggleListed}
          onAdd={addUser}
          onRename={renameUser}
          onDelete={deleteUser}
        />
      )}

      {screen === 'music' && (
        <MusicScreen stationId={radio.stationId} status={radio.status} onPlay={radio.play} />
      )}

      {screen === 'aerobic' && !mobile && (
        <AerobicScreen
          subscribe={subscribeMotion}
          link={cloud.link}
          syncStatus={cloud.status}
          onLogIn={() => navigate('account')}
          onOtherMode={() => setScreen('sensors')}
        />
      )}

      {(screen === 'sensors' || (screen === 'aerobic' && mobile)) && (
        <SensorsScreen
          mobile={mobile}
          subscribe={subscribeMotion}
          motion={motion}
          signedIn={signedIn}
        />
      )}

      {danceRequest && motion.status === 'off' && (
        <DanceInvite onStart={acceptDance} onClose={closeDanceRequest} />
      )}

      {(following || repsInvited) && (
        <RepFollow
          motion={motion}
          invited={Boolean(repsInvited)}
          onAccept={acceptReps}
          onDecline={closeRepsRequest}
          onClose={motion.stop}
        />
      )}

      {screen === 'account' && <AccountScreen cloud={cloud} />}

      {screen === 'settings' && (
        <SettingsScreen
          newInterface={newInterface}
          onNewInterfaceChange={(on) => {
            saveNewInterface(on);
            setNewInterface(on);
          }}
        />
      )}

      {screen === 'home' && (
        <HomeScreen
          programs={programs}
          favoriteIds={favoriteIds}
          isVisible={isVisible}
          onStart={(program) => startWorkout(program.exerciseIds, 'home', program.name, program.id)}
          onAll={() => navigate('programs')}
        />
      )}

      {screen === 'more' && <MoreScreen lastId={lastMoreId} onNavigate={navigate} />}

      {screen === 'create' && (
        <CreateScreen
          onBody={() => navigate('body')}
          onManual={() => openEditor(draft.id ? EMPTY_DRAFT : draft, 'create')}
        />
      )}

      {screen === 'users' && (
        <UsersScreen
          users={getUsers(listedIds)}
          activeIds={activeIds}
          programName={pendingWorkout.programName}
          onToggle={toggleUser}
          onStart={() => beginWorkout(pendingWorkout)}
          phoneInvite={invitePhone}
          phoneLive={phoneLive}
        />
      )}

      {screen === 'workout' && (
        <WorkoutScreen
          workout={workout}
          users={getUsers(workout.userIds)}
          weights={weights}
          onAdjustWeight={adjustWeight}
          onFinishExercise={finishExercise}
          onEndWorkout={endWorkout}
          phoneInvite={invitePhone}
          subscribe={mobile ? null : subscribeMotion}
          motion={mobile && signedIn ? motion : null}
          onStartReps={() => {
            // הטלוויזיה צריכה להיות באותו אימון
            if (broadcast.status === 'off') broadcast.toggle();
            motion.start();
          }}
        />
      )}

      {screen === 'summary' && (
        <SummaryScreen
          summary={summary}
          getWeightText={(id) => formatWeights(getUsers(summary.userIds), weights, id)}
          onClose={goBack}
        />
      )}

      {screen === 'programs' && (
        <ProgramsScreen
          mobile={mobile}
          newInterface={newInterface}
          programs={programs}
          categoryId={categoryId}
          onCategoryChange={setCategoryId}
          favoriteIds={favoriteIds}
          onToggleFavorite={toggleFavorite}
          getWeightText={getWeightText}
          isVisible={isVisible}
          selectedId={selectedProgramId}
          onSelect={(id) => {
            setSelectedProgramId(id);
            setOpenedExerciseId(null);
          }}
          openedExerciseId={openedExerciseId}
          onOpenExercise={openExercise}
          skipped={skipped}
          onToggleSkip={toggleSkip}
          managing={managingPrograms}
          onManagingChange={setManagingPrograms}
          onStart={(program) => {
            setSelectedProgramId(program.id);
            startWorkout(program.exerciseIds, 'programs', program.name, program.id);
          }}
          onCreate={() =>
            newInterface
              ? navigate('create')
              : openEditor(draft.id ? EMPTY_DRAFT : draft, 'programs')
          }
          // חזרה לעריכה שלא נשמרה ממשיכה מאותה נקודה
          onEdit={(program) =>
            openEditor(draft.id === program.id ? draft : program, 'programs')
          }
          onDelete={deleteProgram}
        />
      )}
    </div>
  );
}
