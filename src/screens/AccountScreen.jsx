import React, { useRef, useState } from 'react';
import NameInput from '../components/NameInput.jsx';
import SectionTitle from '../components/SectionTitle.jsx';
import { SECTIONS } from '../data/theme.js';
import '../styles/users.css';
import '../styles/account.css';

const MIN_PASSWORD_LENGTH = 6; // הדרישה של Firebase

// ממולאים מראש, ואפשר לשנות אותם. חשבון בדיקות לזמן הפיתוח: הסיסמה כאן גלויה לכולם
const DEFAULT_EMAIL = 'tomerzt1@gmail.com';
const DEFAULT_PASSWORD = '666666';

const STATUS_TEXT = {
  loading: 'מתחבר…',
  syncing: 'מסנכרן…',
  synced: '✓ הכול מסונכרן',
  offline: 'אין חיבור כרגע. השינויים נשמרים במכשיר ויסונכרנו כשהחיבור יחזור.',
  error: 'הסנכרון נכשל. השינויים נשמרים במכשיר. אפשר לסגור ולפתוח את האפליקציה כדי לנסות שוב.',
};

const ERRORS = {
  'auth/invalid-credential': 'האימייל או הסיסמה לא נכונים',
  'auth/email-already-in-use': 'כבר יש חשבון עם האימייל הזה. אפשר להתחבר אליו.',
  'auth/invalid-email': 'האימייל לא תקין',
  'auth/weak-password': 'הסיסמה חלשה מדי. כדאי לבחור ארוכה יותר.',
  'auth/too-many-requests': 'היו יותר מדי ניסיונות. כדאי לחכות כמה דקות.',
  'auth/user-disabled': 'החשבון הזה חסום',
  'auth/network-request-failed': 'אין חיבור לאינטרנט',
};
const errorText = ({ code }) => ERRORS[code] ?? 'משהו השתבש. כדאי לנסות שוב.';

function SignedIn({ cloud }) {
  const [confirming, setConfirming] = useState(false);
  return (
    <>
      <div className="account__email" dir="ltr">
        {cloud.email}
      </div>
      <div className="users__hint" role="status">
        {STATUS_TEXT[cloud.status]}
      </div>
      <div className="users__hint">
        התוכניות, המועדפות, המתאמנים והמשקלים משותפים לכל מכשיר שמחובר לחשבון הזה.
      </div>
      <div className="users__form-buttons">
        <button
          type="button"
          className="btn users__cancel"
          data-autofocus
          onClick={() => (confirming ? cloud.logOut() : setConfirming(true))}
          onBlur={() => setConfirming(false)}
        >
          {confirming ? 'להתנתק? הנתונים יישארו במכשיר' : 'התנתקות'}
        </button>
      </div>
    </>
  );
}

function SignInForm({ cloud }) {
  const [registering, setRegistering] = useState(false);
  const [email, setEmail] = useState(DEFAULT_EMAIL);
  const [password, setPassword] = useState(DEFAULT_PASSWORD);
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  // { text, ok }
  const [message, setMessage] = useState(null);
  const emailRef = useRef(null);
  const passwordRef = useRef(null);

  const fail = (text) => setMessage({ text, ok: false });

  const perform = async (action) => {
    if (busy) return;
    setBusy(true);
    setMessage(null);
    try {
      await action();
    } catch (error) {
      fail(errorText(error));
    } finally {
      setBusy(false);
    }
  };

  const submit = () => {
    if (!email.trim()) return fail('צריך לכתוב אימייל');
    if (!password) return fail('צריך לכתוב סיסמה');
    if (registering && password.length < MIN_PASSWORD_LENGTH) {
      return fail(`הסיסמה צריכה להיות באורך ${MIN_PASSWORD_LENGTH} תווים לפחות`);
    }
    return perform(() =>
      registering ? cloud.register(email.trim(), password) : cloud.logIn(email.trim(), password)
    );
  };

  const reset = () => {
    if (!email.trim()) return fail('צריך לכתוב אימייל, ואליו יישלח קישור לאיפוס');
    return perform(async () => {
      await cloud.resetPassword(email.trim());
      setMessage({ text: 'אם יש חשבון עם האימייל הזה, נשלח אליו קישור לאיפוס הסיסמה.', ok: true });
    });
  };

  const change = (setter) => (e) => {
    setMessage(null);
    setter(e.target.value);
  };

  const submitName = registering ? 'יצירת חשבון' : 'התחברות';

  return (
    <>
      <div className="users__hint">
        עם חשבון אחד רואים את אותן תוכניות בטלוויזיה ובטלפון. מתחברים פעם אחת בכל מכשיר.
      </div>
      <div className="account__modes">
        {[false, true].map((mode) => (
          <button
            key={String(mode)}
            type="button"
            className={`btn account__mode${registering === mode ? ' account__mode--active' : ''}`}
            aria-pressed={registering === mode}
            data-autofocus={!mode || undefined}
            onClick={() => {
              setMessage(null);
              setRegistering(mode);
            }}
          >
            {mode ? 'חשבון חדש' : 'יש לי חשבון'}
          </button>
        ))}
      </div>

      <form
        className="users__form"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <label className="account__field">
          אימייל
          <NameInput
            inputRef={emailRef}
            className="users__input"
            dir="ltr"
            name="email"
            inputMode="email"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            autoComplete="username"
            value={email}
            onChange={change(setEmail)}
            onDone={() => passwordRef.current.focus()}
          />
        </label>
        <label className="account__field">
          סיסמה{registering && ` (לפחות ${MIN_PASSWORD_LENGTH} תווים)`}
          <NameInput
            inputRef={passwordRef}
            type={showPassword ? 'text' : 'password'}
            className="users__input"
            dir="ltr"
            name="password"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            autoComplete={registering ? 'new-password' : 'current-password'}
            value={password}
            onChange={change(setPassword)}
            onDone={submit}
          />
        </label>
        {message && (
          <div className={message.ok ? 'account__success' : 'users__error'} role="alert">
            {message.text}
          </div>
        )}
        <div className="users__form-buttons">
          <button type="submit" className="btn users__save">
            {busy ? 'רגע…' : submitName}
          </button>
          <button
            type="button"
            className="btn users__cancel"
            aria-pressed={showPassword}
            onClick={() => setShowPassword(!showPassword)}
          >
            {showPassword ? 'הסתרת הסיסמה' : 'הצגת הסיסמה'}
          </button>
          {!registering && (
            <button type="button" className="btn users__cancel" onClick={reset}>
              שכחתי סיסמה
            </button>
          )}
        </div>
      </form>
    </>
  );
}

/** חשבון: התחברות עם אימייל וסיסמה, ומצב הסנכרון בין המכשירים. */
export default function AccountScreen({ cloud }) {
  return (
    <main className="users panel">
      <SectionTitle as="h1" {...SECTIONS.account} className="users__title">
        חשבון
      </SectionTitle>
      {cloud.email ? (
        <SignedIn cloud={cloud} />
      ) : cloud.status === 'loading' ? (
        <div className="users__hint" role="status">
          {STATUS_TEXT.loading}
        </div>
      ) : (
        <SignInForm cloud={cloud} />
      )}
    </main>
  );
}
