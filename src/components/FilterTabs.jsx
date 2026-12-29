import React from 'react';
import '../styles/filter-tabs.css';

/** שורת כפתורי סינון. options: [{ id, name, icon?, tint?, count?, inProgram? }], inProgram - כמה תרגילים בתוכנית */
export default function FilterTabs({ label, options, value, onChange, small, autofocus }) {
  return (
    <div
      className={`filter-tabs${small ? ' filter-tabs--small' : ''}`}
      role="group"
      aria-label={label}
    >
      {options.map(({ id, name, icon, tint, count, inProgram }) => {
        const active = id === value;
        return (
          <button
            key={id}
            type="button"
            className={`btn filter-tabs__item${active ? ' filter-tabs__item--active' : ''}${
              inProgram ? ' filter-tabs__item--in-program' : ''
            }`}
            style={tint && { '--tint': tint }}
            aria-pressed={active}
            data-autofocus={(autofocus && active) || undefined}
            onClick={() => onChange(id)}
          >
            {icon}
            {name}
            {count !== undefined && <span className="filter-tabs__count">{count}</span>}
            {inProgram > 0 && (
              <span className="filter-tabs__in-program" aria-label={`${inProgram} בתוכנית`}>
                ✓ {inProgram}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
