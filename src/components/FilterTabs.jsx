import React from 'react';
import '../styles/filter-tabs.css';

/** שורת כפתורי סינון. options: [{ id, name, count? }] */
export default function FilterTabs({ label, options, value, onChange, small, autofocus }) {
  return (
    <div
      className={`filter-tabs${small ? ' filter-tabs--small' : ''}`}
      role="group"
      aria-label={label}
    >
      {options.map(({ id, name, count }) => {
        const active = id === value;
        return (
          <button
            key={id}
            type="button"
            className={`btn filter-tabs__item${active ? ' filter-tabs__item--active' : ''}`}
            aria-pressed={active}
            data-autofocus={(autofocus && active) || undefined}
            onClick={() => onChange(id)}
          >
            {name}
            {count !== undefined && <span className="filter-tabs__count">{count}</span>}
          </button>
        );
      })}
    </div>
  );
}
