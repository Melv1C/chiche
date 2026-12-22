import { History, Undo2 } from 'lucide-react';
import { useId, useRef, useState, type CSSProperties } from 'react';

import { Links, Secondary, canLog, hueOf, levelOf, moodOf } from './pages';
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

import './variant-o.css';

const SAYS: Record<ReturnType<typeof moodOf>, string[]> = {
  sulking: ['J’ai faim. Je dis ça.', 'Tu m’as oublié\u00a0?', 'Personne ne m’aime.'],
  mocking: ['Encore un peu\u00a0?', 'Pas mal. Continue.', 'Je garde de la place.'],
  proud: ['Je n’en peux plus.', 'Repas parfait.', 'On danse\u00a0?'],
  warning: ['Stop. Je suis plein.', 'Plus une miette.'],
  surprised: ['Oh !'],
};

/** Every goal is a character with an appetite. Pick one, feed it, watch it dance once it is full. */
export function VariantO({ game }: { game: Game }) {
  const { goals } = game;
  const rootRef = useRef<HTMLDivElement>(null);
  const [picked, setPicked] = useState((goals.find(isTodo) ?? goals[0]).id);
  const [sheet, setSheet] = useState<string | null>(null);
  const index = Math.max(
    goals.findIndex(({ id }) => id === picked),
    0,
  );
  const goal = goals[index];
  const wasLogged = game.lastLog?.id === goal.id;
  const lines =
    SAYS[goal.kind === 'less' && amountOf(goal) > goal.target ? 'warning' : moodOf(goal)];

  return (
    <div
      ref={rootRef}
      className="vo"
      data-hue={hueOf(index)}
      onPointerMove={({ clientX, clientY }) => {
        const box = rootRef.current?.getBoundingClientRect();

        if (box) {
          rootRef.current?.style.setProperty(
            '--look-x',
            String((clientX - box.left) / box.width - 0.5),
          );
          rootRef.current?.style.setProperty(
            '--look-y',
            String((clientY - box.top) / box.height - 0.4),
          );
        }
      }}
    >
      <section className="vo-stage" aria-label={goal.title}>
        <div className="vo-words">
          <h1>{goal.title}</h1>
          <p aria-live="polite">
            {statusOf(goal)}. <em>«&nbsp;{lines[(game.turn + index) % lines.length]}&nbsp;»</em>
          </p>
        </div>
        <div className="vo-star" key={goal.id}>
          <div key={wasLogged ? game.turn : 'idle'} className={wasLogged ? 'vo-chomp' : undefined}>
            <Creature goal={goal} look={index} />
          </div>
          {wasLogged && <i key={`pea-${game.turn}`} className="vo-pea" />}
        </div>
        <span className="vo-count">
          {amountOf(goal)}
          <small>/{goal.target}</small>
        </span>
      </section>

      <div className="vo-dock">
        {canLog(goal) ? (
          <button type="button" className="vo-main" onClick={() => game.log(goal)}>
            {actionOf(goal)}
          </button>
        ) : (
          <b className="vo-main">C’est fait</b>
        )}
        <div>
          <button type="button" onClick={() => setSheet(goal.id)}>
            <History aria-hidden size={18} /> {streakOf(goal) ?? 'Historique'}
          </button>
          {wasLogged && (
            <button type="button" onClick={game.undo}>
              <Undo2 aria-hidden size={18} /> Annuler
            </button>
          )}
        </div>
      </div>

      <ul className="vo-crowd" hidden={goals.length === 1} data-many={goals.length > 6}>
        {goals.map((item, i) => (
          <li key={item.id} data-hue={hueOf(i)}>
            <button type="button" aria-pressed={i === index} onClick={() => setPicked(item.id)}>
              <Creature goal={item} look={i} />
              <b>{item.title}</b>
            </button>
          </li>
        ))}
      </ul>
      <Links onOpen={setSheet} />
      <Secondary sheet={sheet} game={game} onClose={() => setSheet(null)} onCreate={setPicked} />
    </div>
  );
}

const circles = (count: number, distance: number, size: number) =>
  Array.from({ length: count }, (_, index) => {
    const angle = (index * 2 * Math.PI) / count - Math.PI / 2;
    const x = (60 + Math.cos(angle) * distance).toFixed(1);
    const y = (62 + Math.sin(angle) * distance).toFixed(1);

    return `M${x} ${y}m-${size} 0a${size} ${size} 0 1 1 ${size * 2} 0a${size} ${size} 0 1 1-${size * 2} 0`;
  }).join('');

/** Silhouettes, in a 120 by 120 box. The nose of the family is that they all have the same eyes. */
const BODIES = [
  'M60 8C74 30 104 50 104 76a44 42 0 0 1-88 0C16 50 46 30 60 8Z',
  'M16 62C16 30 36 12 60 12s44 18 44 50v48q-11 12-22 0-11-12-22 0-11 12-22 0-11 12-22 0Z',
  'M34 16h52a22 22 0 0 1 22 22v56a22 22 0 0 1-22 22H34a22 22 0 0 1-22-22V38a22 22 0 0 1 22-22Z',
  `${circles(8, 37, 17)}M60 22a40 40 0 1 1 0 80 40 40 0 1 1 0-80Z`,
  'M20 8 42 28h36L100 8q10 26 10 58a50 50 0 0 1-100 0Q10 34 20 8Z',
  `${circles(4, 26, 30)}M60 34a28 28 0 1 1 0 56 28 28 0 1 1 0-56Z`,
];

function Creature({ goal, look }: { goal: Goal; look: number }) {
  const clip = useId();
  const mood = moodOf(goal);
  const body = BODIES[look % BODIES.length];
  const isFull = mood === 'proud';
  const isSick = goal.kind === 'less' && amountOf(goal) > goal.target;
  const level = isKept(goal) && goal.kind !== 'less' ? 1 : levelOf(goal);

  return (
    <svg
      viewBox="-14 0 148 146"
      aria-hidden
      className="vo-creature"
      data-mood={isSick ? 'sick' : mood}
      style={{ '--beat': `${((look * 37) % 20) / -10}s` } as CSSProperties}
    >
      <g className="vo-legs">
        <path d="M44 104v32h-11M76 104v32h11" />
      </g>
      <g className="vo-body">
        <path
          className="vo-arms"
          d={
            isFull
              ? 'M18 66Q-6 54-2 26M102 66q24-12 20-40'
              : mood === 'mocking'
                ? 'M18 72Q-6 78-6 58M102 72q24 6 24-14'
                : 'M18 76Q-4 88-4 108M102 76q22 12 22 32'
          }
        />
        <clipPath id={clip}>
          <path d={body} />
        </clipPath>
        <path d={body} className="vo-empty" />
        <g clipPath={`url(#${clip})`}>
          <rect
            x="0"
            y="0"
            width="120"
            height="124"
            className="vo-food"
            style={{ transform: `translateY(${(1 - level) * 116}px)` }}
          />
        </g>
        {isFull ? (
          <g className="vo-line">
            <path d="M30 60q10-13 20 0M70 60q10-13 20 0" />
            <path d="M42 74h36q-2 22-18 22T42 74Z" className="vo-mouth" />
          </g>
        ) : (
          <>
            <g className="vo-eyes">
              <circle cx="42" cy="56" r="13" />
              <circle cx="78" cy="56" r="13" />
              <g>
                <circle cx="42" cy="56" r="6.5" />
                <circle cx="78" cy="56" r="6.5" />
              </g>
            </g>
            <g className="vo-line">
              {mood === 'sulking' && <path d="M48 88q12-11 24 0" />}
              {mood === 'mocking' && <path d="M46 80q16 14 30-2" />}
              {mood === 'warning' && <path d="M46 84h28" />}
            </g>
          </>
        )}
      </g>
    </svg>
  );
}
