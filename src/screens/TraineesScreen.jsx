import React, { useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { UserPlus } from 'lucide-react';
import NameInput from '../components/NameInput.jsx';
import SectionTitle from '../components/SectionTitle.jsx';
import { SECTIONS } from '../data/theme.js';
import { MAIN_USER_ID, MAX_NAME_LENGTH } from '../data/users.js';
import '../styles/users.css';

/** "מתאמנים": ניהול המתאמנים, וסימון מי מהם יופיע במסך התחלת האימון. */
export default function TraineesScreen({
  users,
  listedIds,
  onToggle,
  onAdd,
  onRename,
  onDelete,
}) {
  // { id, name }, ובמתאמן חדש id ריק
  const [form, setForm] = useState(null);
  const [error, setError] = useState('');
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [lastWarning, setLastWarning] = useState(false);
  const inputRef = useRef(null);
  const addRef = useRef(null);
  const listRef = useRef(null);

  const handleToggle = (id) => {
    const isLast = listedIds.length === 1 && listedIds[0] === id;
    setLastWarning(isLast);
    if (!isLast) onToggle(id);
  };

  const openForm = (nextForm) => {
    // הפוקוס עובר לשדה מיד, כחלק מהלחיצה, כדי שהמקלדת של אנדרואיד תיפתח
    flushSync(() => {
      setError('');
      setLastWarning(false);
      setConfirmingDelete(false);
      setForm(nextForm);
    });
    inputRef.current.focus();
    inputRef.current.select();
  };

  const closeForm = () => {
    const editedId = form.id;
    flushSync(() => setForm(null));
    // חוזרים למתאמן שנערך. אחרי הוספה או מחיקה חוזרים לכפתור ההוספה
    const row = editedId && listRef.current.querySelector(`[data-user-id="${editedId}"]`);
    (row || addRef.current).focus();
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
      <SectionTitle as="h1" {...SECTIONS.trainees} className="users__title">
        מתאמנים
      </SectionTitle>
      {lastWarning ? (
        <div className="users__error" role="alert">
          צריך להשאיר לפחות מתאמן אחד מסומן
        </div>
      ) : (
        <div className="users__hint">מי שמסומן כאן יופיע במסך התחלת האימון</div>
      )}

      <ul ref={listRef} className="users__list">
        {users.map((user, index) => {
          const listed = listedIds.includes(user.id);
          return (
            <li key={user.id} className="users__row">
              <button
                type="button"
                className={`btn users__toggle${listed ? ' users__toggle--active' : ''}`}
                aria-pressed={listed}
                data-autofocus={index === 0 || undefined}
                onClick={() => handleToggle(user.id)}
              >
                <span className="users__check" aria-hidden="true">
                  {listed && '✓'}
                </span>
                {user.name}
              </button>
              <button
                type="button"
                className="btn users__edit"
                data-user-id={user.id}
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
          ref={addRef}
          type="button"
          className="btn users__add"
          onClick={() => openForm({ id: null, name: '' })}
        >
          <UserPlus className="btn__icon" aria-hidden="true" />
          מתאמן חדש
        </button>
      )}
    </main>
  );
}
