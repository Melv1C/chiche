import { X } from 'lucide-react';
import { useEffect, useRef, type ReactNode } from 'react';

import { DAYS, EMOJIS, TODAY, type Game, type Goal } from './store';

/** PROTOTYPE. Behaviour shared by the variants, without looks: each variant styles the classes. */
export function Sheet({
  title,
  onClose,
  children,
}: {
  title?: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeRef.current?.focus({ preventScroll: true });
  }, []);

  return (
    <div
      className="p-sheet"
      role="dialog"
      aria-label={title}
      onKeyDown={event => {
        if (event.key === 'Escape') {
          onClose();
        }
      }}
    >
      <button type="button" className="p-sheet-back" aria-label="Fermer" onClick={onClose} />
      <div className="p-sheet-body">
        <header>
          <h2>{title}</h2>
          <button ref={closeRef} type="button" className="p-close" onClick={onClose}>
            <X aria-hidden size={20} strokeWidth={3} /> Fermer
          </button>
        </header>
        {children}
      </div>
    </div>
  );
}

export function Stepper({
  value,
  label,
  min = 0,
  onChange,
}: {
  value: number;
  label: string;
  min?: number;
  onChange: (value: number) => void;
}) {
  return (
    <span className="p-stepper">
      <button
        type="button"
        aria-label={`Enlever 1, ${label}`}
        disabled={value <= min}
        onClick={() => onChange(value - 1)}
      >
        −
      </button>
      <output aria-label={label}>{value}</output>
      <button type="button" aria-label={`Ajouter 1, ${label}`} onClick={() => onChange(value + 1)}>
        +
      </button>
    </span>
  );
}

export function Corrections({ goal, game }: { goal: Goal; game: Game }) {
  return (
    <ul className="p-days">
      {DAYS.map((day, index) => (
        <li key={day.name}>
          <span>{index === TODAY ? 'Aujourd’hui' : day.name}</span>
          <Stepper
            value={goal.days[index]}
            label={`${goal.title}, ${day.name}`}
            onChange={amount => game.setDay(goal.id, index, amount)}
          />
        </li>
      )).toReversed()}
    </ul>
  );
}

export function Reactions({ event, game }: { event: Game['events'][number]; game: Game }) {
  return (
    <span className="p-reactions">
      {EMOJIS.map((emoji, index) => (
        <button
          key={emoji}
          type="button"
          aria-pressed={event.mine[index]}
          onClick={() => game.react(event.id, index)}
        >
          {emoji} {event.counts[index] > 0 && event.counts[index]}
        </button>
      ))}
    </span>
  );
}

export function Choice<T extends string>({
  legend,
  value,
  options,
  onChange,
}: {
  legend: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <fieldset className="p-choice">
      <legend>{legend}</legend>
      <div>
        {options.map(option => (
          <button
            key={option.value}
            type="button"
            aria-pressed={value === option.value}
            onClick={() => onChange(option.value)}
          >
            {option.label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

/** Settings are not what this prototype asks about: every variant shows the same three lines. */
export function Settings() {
  return (
    <ul className="p-settings">
      <li>
        <span>Rappel du soir</span>
        <b>20 h 30</b>
      </li>
      <li>
        <span>Mon compte</span>
        <b>Camille</b>
      </li>
      <li>
        <span>Se déconnecter</span>
      </li>
    </ul>
  );
}
