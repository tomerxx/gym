import React, { useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import NameInput from '../components/NameInput.jsx';
import { MAIN_USER_ID, MAX_NAME_LENGTH } from '../data/users.js';
import '../styles/users.css';

/** "מי מתאמן?": בחירת המתאמנים לפני אימון, והוספה ועריכה שלהם. */
export default function UsersScreen({
  users,
  activeIds,
  programName,
  onToggle,
  onAdd,
  onRename,
  onDelete,
  onStart,
}) {
  // { id, name }, ובמתאמן חדש id ריק
  const [form, setForm] = useState(null);
  const [error, setError] = useState('');
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const inputRef = useRef(null);
  const startRef = useRef(null);
  const activeCount = users.filter(({ id }) => activeIds.includes(id)).length;

  const openForm = (nextForm) => {
    // הפוקוס עובר לשדה מיד, כחלק מהלחיצה, כדי שהמקלדת של אנדרואיד תיפתח
    flushSync(() => {
      setError('');
      setConfirmingDelete(false);
      setForm(nextForm);
    });
    inputRef.current.focus();
    inputRef.current.select();
  };

  const closeForm = () => {
    flushSync(() => setForm(null));
    startRef.current.focus();
  };

  const saveForm = () => {
    const name = form.name.trim();
    if (!name) {
      setError('צריך לכתוב שם');
    } else if (users.some((user) => user.id !== form.id && user.name === name)) {
      setError('יש כבר מתאמן בשם הזה');
    } else {
      if (form.id) onRename(form.id, name);
      else onAdd(name);
      closeForm();
    }
  };

  const handleDelete = () => {
    if (!confirmingDelete) {
      setConfirmingDelete(true);
      return;
    }
    onDelete(form.id);
    closeForm();
  };

  return (
    <main className="users panel">
      <h1 className="users__title">מי מתאמן?</h1>
      {programName && <div className="users__program">{programName}</div>}

      <ul className="users__list">
        {users.map((user) => {
          const active = activeIds.includes(user.id);
          return (
            <li key={user.id} className="users__row">
              <button
                type="button"
                className={`btn users__toggle${active ? ' users__toggle--active' : ''}`}
                aria-pressed={active}
                onClick={() => onToggle(user.id)}
              >
                <span className="users__check" aria-hidden="true">
                  {active && '✓'}
                </span>
                {user.name}
              </button>
              <button
                type="button"
                className="btn users__edit"
                aria-label={`עריכת ${user.name}`}
                onClick={() => openForm({ id: user.id, name: user.name })}
              >
                עריכה
              </button>
            </li>
          );
        })}
      </ul>

      {form ? (
        <div className="users__form">
          <label className="users__label">
            {form.id ? 'שם:' : 'שם המתאמן החדש:'}
            <NameInput
              key={form.id ?? 'new'}
              inputRef={inputRef}
              className="users__input"
              value={form.name}
              maxLength={MAX_NAME_LENGTH}
              startUnlocked
              onChange={(e) => {
                setError('');
                setForm({ ...form, name: e.target.value });
              }}
              onDone={saveForm}
            />
          </label>
          {error && (
            <div className="users__error" role="alert">
              {error}
            </div>
          )}
          <div className="users__form-buttons">
            <button type="button" className="btn users__save" onClick={saveForm}>
              {form.id ? 'שמירה' : 'הוספה'}
            </button>
            <button type="button" className="btn users__cancel" onClick={closeForm}>
              ביטול
            </button>
            {form.id && form.id !== MAIN_USER_ID && (
              <button
                type="button"
                className="btn users__delete"
                onClick={handleDelete}
                onBlur={() => setConfirmingDelete(false)}
              >
                {confirmingDelete ? 'למחוק עם המשקלים?' : 'מחיקה'}
              </button>
            )}
          </div>
        </div>
      ) : (
        <button
          type="button"
          className="btn users__add"
          onClick={() => openForm({ id: null, name: '' })}
        >
          + הוספת מתאמן
        </button>
      )}

      <button
        ref={startRef}
        type="button"
        className="btn users__start"
        data-autofocus
        disabled={activeCount === 0}
        onClick={onStart}
      >
        {activeCount === 0 ? 'צריך לסמן לפחות מתאמן אחד' : 'התחלת אימון'}
      </button>
    </main>
  );
}
