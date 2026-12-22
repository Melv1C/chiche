import { Check, Undo2 } from 'lucide-react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';

import { Mascot } from '@/features/mascot/components/mascot';

import { Links, Secondary, canLog, hueOf, levelOf } from './pages';
import {
  actionOf,
  amountOf,
  isKept,
  isTodo,
  statusOf,
  streakOf,
  type Game,
  type Goal,
} from './store';

import './variant-l.css';

/** The plain one: a list where the only colour is what you can press. What is done folds away. */
export function VariantL({ game }: { game: Game }) {
  const listRef = useRef<HTMLDivElement>(null);
  const placesRef = useRef(new Map<string, DOMRect>());
  const [settled, setSettled] = useState(game.goals);
  const [sheet, setSheet] = useState<string | null>(null);
  const { goals } = game;

  // WARNING: a row waits before it folds, or a second tap would land on another goal
  useEffect(() => {
    const timer = setTimeout(() => setSettled(goals), goals.length === settled.length ? 1100 : 0);

    return () => clearTimeout(timer);
  }, [goals, settled.length]);

  useLayoutEffect(() => {
    const places = new Map<string, DOMRect>();

    for (const element of listRef.current?.querySelectorAll<HTMLElement>('[data-flip]') ?? []) {
      const id = String(element.dataset.flip);
      const next = element.getBoundingClientRect();
      const last = placesRef.current.get(id);

      places.set(id, next);

      if (last && Math.abs(last.top - next.top) + Math.abs(last.left - next.left) > 2) {
        element.animate(
          [
            { transform: `translate(${last.left - next.left}px, ${last.top - next.top}px)` },
            { transform: 'none' },
          ],
          { duration: 420, easing: 'cubic-bezier(0.3, 1.2, 0.5, 1)' },
        );
      }
    }

    placesRef.current = places;
  }, [settled]);

  const placeOf = (goal: Goal) => settled.find(({ id }) => id === goal.id) ?? goal;
  const rows = goals.map((goal, index) => ({ goal, hue: hueOf(index), place: placeOf(goal) }));
  const isDone = (goal: Goal) => goal.kind !== 'less' && isKept(goal);
  const todo = rows.filter(({ place }) => isTodo(place));
  const calm = rows.filter(({ place }) => !isTodo(place) && !isDone(place));
  const done = rows.filter(({ place }) => isDone(place));
  const left = goals.filter(isTodo).length;
  const size = todo.length === 1 ? 'solo' : todo.length === 2 ? 'big' : 'normal';

  return (
    <div className="vl">
      <div ref={listRef} className="vl-scroll">
        <header>
          <div>
            <h1>
              {left === 0 ? 'Rien à faire.' : left === 1 ? 'Plus qu’une.' : `${left} à finir`}
            </h1>
            <p aria-live="polite">{game.turn > 0 ? game.line : 'Mardi 10 mars'}</p>
          </div>
          <span key={game.turn}>
            <Mascot mood={game.mood} />
          </span>
        </header>

        <ul data-size={size}>
          {todo.map(row => (
            <Row key={row.goal.id} {...row} game={game} onOpen={() => setSheet(row.goal.id)} />
          ))}
        </ul>

        {calm.length > 0 && (
          <>
            <h2>Sans urgence</h2>
            <ul>
              {calm.map(row => (
                <Row key={row.goal.id} {...row} game={game} onOpen={() => setSheet(row.goal.id)} />
              ))}
            </ul>
          </>
        )}

        {done.length > 0 && (
          <>
            <h2>C’est fait</h2>
            <ul className="vl-done">
              {done.map(({ goal, hue }) => (
                <li key={goal.id} data-flip={goal.id} data-hue={hue}>
                  <button type="button" onClick={() => setSheet(goal.id)}>
                    <Check aria-hidden size={18} strokeWidth={4} /> {goal.title}
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
      {game.lastLog && (
        <button type="button" className="vl-undo" onClick={game.undo}>
          <Undo2 aria-hidden size={18} strokeWidth={3} /> Annuler
        </button>
      )}
      <Links onOpen={setSheet} />
      <Secondary sheet={sheet} game={game} onClose={() => setSheet(null)} />
    </div>
  );
}

function Row({
  goal,
  hue,
  game,
  onOpen,
}: {
  goal: Goal;
  hue: number;
  game: Game;
  onOpen: () => void;
}) {
  const wasLogged = game.lastLog?.id === goal.id;
  const isDone = goal.kind !== 'less' && isKept(goal);

  return (
    <li className="vl-row" data-flip={goal.id} data-hue={hue} data-done={isDone}>
      <button type="button" className="vl-text" onClick={onOpen}>
        <b>{goal.title}</b>
        <span>{statusOf(goal)}</span>
        <small>{streakOf(goal)}</small>
      </button>
      <button
        type="button"
        className="vl-press"
        disabled={!canLog(goal)}
        aria-label={`${actionOf(goal)} : ${goal.title}`}
        onClick={() => game.log(goal)}
      >
        <i style={{ height: `${levelOf(goal) * 100}%` }} />
        <b>
          {isDone ? (
            <Check aria-hidden size={30} strokeWidth={4} />
          ) : goal.kind === 'challenge' ? (
            'Fait'
          ) : (
            '+1'
          )}
        </b>
        <span>
          {amountOf(goal)}/{goal.target}
        </span>
        {wasLogged && <em key={game.turn}>{goal.kind === 'challenge' ? 'Oui !' : '+1'}</em>}
      </button>
    </li>
  );
}
