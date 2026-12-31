import React, { useState } from 'react';
import { Heart, Pencil, Play, Plus } from 'lucide-react';
import BodyFigure from '../components/BodyFigure.jsx';
import FavoriteButton from '../components/FavoriteButton.jsx';
import FilterTabs from '../components/FilterTabs.jsx';
import ProgramDetails from '../components/ProgramDetails.jsx';
import SectionTitle from '../components/SectionTitle.jsx';
import { findExercise } from '../data/exercises.js';
import { getMuscle } from '../data/muscles.js';
import { PROGRAM_CATEGORIES, findCategory, isStarter } from '../data/programCategories.js';
import { CATEGORY_THEME, SECTIONS } from '../data/theme.js';
import '../styles/programs.css';

const CATEGORY_TABS = PROGRAM_CATEGORIES.map(({ id, name }) => {
  const { Icon, tint } = CATEGORY_THEME[id];
  return { id, name, tint, icon: <Icon aria-hidden="true" /> };
});

export default function ProgramsScreen({
  newInterface,
  mobile,
  programs,
  categoryId,
  onCategoryChange,
  favoriteIds,
  onToggleFavorite,
  getWeightText,
  isVisible,
  selectedId,
  onSelect,
  openedExerciseId,
  onOpenExercise,
  skipped,
  onToggleSkip,
  managing,
  onManagingChange,
  onStart,
  onCreate,
  onEdit,
  onDelete,
}) {
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  // בטלפון אין פוקוס של שלט: לחיצה פותחת את הכרטיס, ובתוכו הפירוט וכפתור ההתחלה
  const [openId, setOpenId] = useState(selectedId);
  const category = findCategory(categoryId);
  const shown = category.filter(programs, favoriteIds);
  const selected = shown.find((program) => program.id === selectedId) || shown[0];

  const handleDelete = (id) => {
    if (confirmDeleteId === id) {
      setConfirmDeleteId(null);
      onDelete(id);
    } else {
      setConfirmDeleteId(id);
    }
  };

  const handleCardClick = (program) => {
    if (managing) onSelect(program.id);
    else if (mobile) {
      onSelect(program.id);
      setOpenId(openId === program.id ? null : program.id);
    } else onStart(program);
  };

  const renderDetails = (program) => (
    <ProgramDetails
      key={program.id}
      program={program}
      getWeightText={getWeightText}
      isVisible={isVisible}
      openedExerciseId={openedExerciseId}
      onOpenExercise={(id) => onOpenExercise(program.id, id)}
      skippedIds={skipped[program.id] ?? []}
      onToggleSkip={(id) => onToggleSkip(program.id, id)}
    />
  );

  return (
    <main className="programs">
      <section className={`panel${managing ? ' panel--managing' : ''}`} data-column>
        <div className="programs__header">
          <SectionTitle {...SECTIONS.programs} className="panel__title">
            {managing ? 'עריכת תוכניות שמורות' : 'תוכניות שמורות'}
          </SectionTitle>
          {programs.length > 0 && (
            <div className="programs__actions">
              {!managing && (
                <button
                  type="button"
                  className="btn manage-button"
                  aria-label="יצירת תוכנית חדשה"
                  onClick={onCreate}
                >
                  <Plus size={24} aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                className={`btn manage-button${managing ? ' manage-button--active' : ''}`}
                aria-pressed={managing}
                aria-label={managing ? 'סיום מצב עריכה' : 'עריכת התוכניות השמורות'}
                data-autofocus={(managing && !openedExerciseId) || undefined}
                onClick={() => onManagingChange(!managing)}
              >
                {managing ? '✓ סיום' : <Pencil size={24} aria-hidden="true" />}
              </button>
            </div>
          )}
        </div>

        {programs.length > 0 && (
          <div className="programs__categories">
            <FilterTabs
              label="קטגוריות של תוכניות"
              options={CATEGORY_TABS}
              value={categoryId}
              onChange={onCategoryChange}
              autofocus={shown.length === 0 && !managing}
            />
          </div>
        )}

        {managing && (
          <p className="manage-notice">מצב עריכה פעיל: אפשר לערוך או למחוק תוכניות.</p>
        )}
        {shown.length === 0 && (
          <p className="programs__empty">
            {category.empty}
          </p>
        )}

        <div className="programs__list" data-list>
          {shown.map((program) => {
            const isSelected = program === selected;
            const isOpen = mobile && !managing && program.id === openId;
            const visible = program.exerciseIds
              .map(findExercise)
              .filter((ex) => ex && isVisible(ex));
            const visibleCount = visible.length;
            const skippedCount = visible.filter((ex) =>
              skipped[program.id]?.includes(ex.id)
            ).length;
            const muscles = visible.map((ex) => getMuscle(ex.id));
            const isFavorite = favoriteIds.includes(program.id);
            const confirming = confirmDeleteId === program.id;
            return (
              <div key={program.id} className={`program${isOpen ? ' program--open' : ''}`}>
                <div className={`program__card${isSelected ? ' program__card--active' : ''}`}>
                  <button
                    type="button"
                    className="program__select"
                    aria-current={isSelected || undefined}
                    aria-expanded={mobile && !managing ? isOpen : undefined}
                    aria-label={
                      managing || mobile
                        ? `${program.name}${isStarter(program) ? ', נבנתה ב-AI' : ''}`
                        : `${program.name}, ${isStarter(program) ? 'נבנתה ב-AI, ' : ''}${visibleCount} תרגילים. התחלת אימון`
                    }
                    data-list-current={isSelected || undefined}
                    data-autofocus={(isSelected && !managing && !openedExerciseId) || undefined}
                    // מעבר על הכרטיס מציג את הפירוט, ולחיצה מתחילה אימון
                    onFocus={() => onSelect(program.id)}
                    onClick={() => handleCardClick(program)}
                  >
                    <div className="program__text">
                      <div className="program__name">
                        {program.name}
                        {managing && isFavorite && (
                          <Heart className="program__favorite" fill="currentColor" aria-label="מועדפת" />
                        )}
                      </div>
                      <div className="program__meta">
                        {visibleCount} תרגילים{skippedCount > 0 && ` • דילוג על ${skippedCount}`}
                      </div>
                    </div>
                    {isStarter(program) && (
                      <span className="program__ai" aria-hidden="true">
                        AI
                      </span>
                    )}
                    {/* במצב עריכה המקום תפוס על ידי כפתורי העריכה והמחיקה */}
                    {!managing && (
                      <div className="program__muscles">
                        <BodyFigure view="front" marked={muscles} />
                        <BodyFigure view="back" marked={muscles} />
                      </div>
                    )}
                  </button>
                  {!managing && (
                    <FavoriteButton
                      active={isFavorite}
                      programName={program.name}
                      onToggle={() => onToggleFavorite(program.id)}
                      onFocus={() => onSelect(program.id)}
                    />
                  )}
                </div>

                {managing && (
                  <>
                    <button
                      type="button"
                      className="btn program__action"
                      aria-label={`עריכת ${program.name}`}
                      onClick={() => onEdit(program)}
                    >
                      עריכה
                    </button>
                    <button
                      type="button"
                      className="btn program__action program__action--delete"
                      aria-label={`${confirming ? 'אישור מחיקת' : 'מחיקת'} ${program.name}`}
                      onClick={() => handleDelete(program.id)}
                      onBlur={() => setConfirmDeleteId(null)}
                    >
                      {confirming ? 'למחוק?' : 'מחיקה'}
                    </button>
                  </>
                )}
                {isOpen && (
                  <div className="program__open">
                    <div className="program__open-actions">
                      <button
                        type="button"
                        className="btn program__start"
                        disabled={visibleCount === skippedCount}
                        onClick={() => onStart(program)}
                      >
                        <Play className="btn__icon" fill="currentColor" aria-hidden="true" />
                        התחלת אימון
                      </button>
                    </div>
                    {renderDetails(program)}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* בממשק החדש מספיק הפלוס למעלה, שמופיע כשיש תוכניות */}
        {(!newInterface || programs.length === 0) && (
          <button
            type="button"
            className="btn programs__create"
            data-autofocus={programs.length === 0 || undefined}
            onClick={onCreate}
          >
            <Plus className="btn__icon" aria-hidden="true" />
            יצירת תוכנית חדשה
          </button>
        )}
      </section>

      {selected && !mobile && renderDetails(selected)}
    </main>
  );
}
