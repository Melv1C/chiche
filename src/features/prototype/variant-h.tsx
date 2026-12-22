import { Award, Plus, Settings2, Undo2, UsersRound } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import { Mascot } from '@/features/mascot/components/mascot';

import { Sheet } from './bits';
import { Badges, Create, Detail, Friends, Me, hueOf } from './pages';
import { TODAY, actionOf, amountOf, isKept, isTodo, type Game, type Goal } from './store';

import './variant-h.css';

const TITLES: Record<string, string> = {
  friends: 'Amis',
  badges: 'Badges',
  me: 'Réglages',
  create: 'Nouvelle promesse',
};

interface Body {
  key: string;
  goalId: string;
  look: number;
  r: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  spin: number;
}

/** One piece per unit since Monday. A challenge day is one big piece. */
const piecesOf = (goal: Goal) =>
  [TODAY - 1, TODAY].reduce(
    (sum, day) =>
      sum + (goal.kind === 'challenge' ? Number(goal.days[day] > 0) : Math.min(goal.days[day], 12)),
    0,
  );

const RADII = [21, 33, 24, 38, 30, 27];

/** A jar: each tap drops a real piece in it, and the mascot climbs on the pile. */
export function VariantH({ game }: { game: Game }) {
  const [sheet, setSheet] = useState<string | null>(null);
  const { goals } = game;
  const left = goals.filter(isTodo).length;
  const total = goals.reduce((sum, goal) => sum + piecesOf(goal), 0);

  return (
    <div className="vh">
      <header>
        <div>
          <h1>{total} pois cette semaine</h1>
          <p aria-live="polite">
            {game.turn > 0 ? game.line : left === 0 ? 'Rien à ajouter.' : `${left} choses à finir`}
          </p>
        </div>
        {game.lastLog && (
          <button type="button" onClick={game.undo}>
            <Undo2 aria-hidden size={18} /> Annuler
          </button>
        )}
      </header>

      <Jar game={game} />

      <ul className="vh-taps">
        {goals.map((goal, index) => (
          <li key={goal.id} data-hue={hueOf(index)}>
            <button
              type="button"
              className="vh-drop"
              disabled={goal.kind === 'challenge' && isKept(goal)}
              aria-label={`${actionOf(goal)} : ${goal.title}`}
              onClick={() => game.log(goal)}
            >
              <Piece look={index % 6} />
              {goal.kind === 'challenge' ? 'C’est fait' : actionOf(goal)}
            </button>
            <button type="button" className="vh-info" onClick={() => setSheet(goal.id)}>
              {goal.title}
              <b>
                {amountOf(goal)}/{goal.target}
              </b>
            </button>
          </li>
        ))}
        <li>
          <button type="button" className="vh-drop vh-new" onClick={() => setSheet('create')}>
            <Plus aria-hidden size={30} strokeWidth={3} />
            Ajouter
          </button>
        </li>
      </ul>

      <nav aria-label="Navigation principale">
        <button type="button" onClick={() => setSheet('friends')}>
          <UsersRound aria-hidden size={20} /> Amis
        </button>
        <button type="button" onClick={() => setSheet('badges')}>
          <Award aria-hidden size={20} /> Badges
        </button>
        <button type="button" onClick={() => setSheet('me')}>
          <Settings2 aria-hidden size={20} /> Réglages
        </button>
      </nav>

      {sheet && (
        <Sheet
          title={TITLES[sheet] ?? goals.find(({ id }) => id === sheet)?.title}
          onClose={() => setSheet(null)}
        >
          {sheet === 'friends' && <Friends game={game} />}
          {sheet === 'badges' && <Badges />}
          {sheet === 'me' && <Me />}
          {sheet === 'create' && (
            <Create
              onCreate={draft => {
                game.create(draft);
                setSheet(null);
              }}
            />
          )}
          {goals
            .filter(({ id }) => id === sheet)
            .map(goal => (
              <Detail key={goal.id} goal={goal} game={game} />
            ))}
        </Sheet>
      )}
    </div>
  );
}

const MASCOT: Body = {
  key: 'mascot',
  goalId: '',
  look: -1,
  r: 46,
  x: 190,
  y: -420,
  vx: 0,
  vy: 0,
  spin: 0,
};

const move = (bodies: Body[], width: number, height: number) => {
  for (const body of bodies) {
    body.vy += 0.5;
    body.vx *= 0.985;
    body.x += body.vx;
    body.y += body.vy;
  }

  for (let pass = 0; pass < 6; pass += 1) {
    for (let i = 0; i < bodies.length; i += 1) {
      const a = bodies[i];

      for (let j = i + 1; j < bodies.length; j += 1) {
        const b = bodies[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const distance = Math.hypot(dx, dy) || 1;
        const overlap = a.r + b.r - distance;

        if (overlap > 0) {
          const nx = dx / distance;
          const ny = dy / distance;
          const weight = b.r ** 2 / (a.r ** 2 + b.r ** 2);
          const push = overlap * 0.6;
          const speed = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
          const kick = speed < 0 ? speed * 0.6 : 0;

          a.x -= nx * push * weight;
          a.y -= ny * push * weight;
          b.x += nx * push * (1 - weight);
          b.y += ny * push * (1 - weight);
          a.vx += nx * kick * weight;
          a.vy += ny * kick * weight;
          b.vx -= nx * kick * (1 - weight);
          b.vy -= ny * kick * (1 - weight);
        }
      }

      if (a.x < a.r || a.x > width - a.r) {
        a.x = Math.min(Math.max(a.x, a.r), width - a.r);
        a.vx *= -0.3;
      }

      if (a.y > height - a.r) {
        a.y = height - a.r;
        a.vy *= -0.25;
        a.vx *= 0.9;
      }
    }
  }

  for (const body of bodies) {
    body.spin += body.look === -1 ? 0 : (body.vx / body.r) * 57;
  }
};

function Jar({ game }: { game: Game }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const bodiesRef = useRef<Body[]>([]);
  const nextRef = useRef(0);
  const [bodies, setBodies] = useState<Body[]>([]);
  const wanted = game.goals.map(piecesOf).join();

  useEffect(() => {
    const isFirst = bodiesRef.current.length === 0;
    const list = isFirst ? [{ ...MASCOT }] : [...bodiesRef.current];

    game.goals.forEach((goal, index) => {
      const mine = list.filter(({ goalId }) => goalId === goal.id);

      for (let i = mine.length; i < piecesOf(goal); i += 1) {
        nextRef.current += 1;
        list.push({
          key: `${goal.id}-${nextRef.current}`,
          goalId: goal.id,
          look: index % 6,
          r: RADII[index % 6],
          x: 60 + ((nextRef.current * 97) % 260),
          y: isFirst ? -30 - nextRef.current * 26 : -40,
          vx: ((nextRef.current * 7) % 5) - 2,
          vy: 0,
          spin: 0,
        });
      }

      for (const extra of mine.slice(piecesOf(goal))) {
        list.splice(list.indexOf(extra), 1);
      }
    });

    bodiesRef.current = list;
    setBodies(list);
  }, [wanted, game.goals]);

  useEffect(() => {
    const isStill = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let frame = 0;

    const draw = () => {
      const box = boxRef.current;

      if (box) {
        for (let i = 0; i < (isStill ? 60 : 1); i += 1) {
          move(bodiesRef.current, box.clientWidth, box.clientHeight);
        }

        bodiesRef.current.forEach(({ key, x, y, r, spin }) => {
          const element = box.querySelector<HTMLElement>(`[data-key='${key}']`);

          if (element) {
            element.style.transform = `translate(${x - r}px, ${y - r}px) rotate(${spin}deg)`;
          }
        });
      }

      frame = requestAnimationFrame(draw);
    };

    draw();

    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <div
      ref={boxRef}
      className="vh-jar"
      aria-hidden
      onClick={() => {
        for (const body of bodiesRef.current) {
          body.vy = -6 - (body.x % 6);
          body.vx += (body.y % 7) - 3;
        }
      }}
    >
      {bodies.map(({ key, look, r }) => (
        <span
          key={key}
          data-key={key}
          data-hue={look === -1 ? undefined : look}
          style={{ width: r * 2, height: r * 2 }}
        >
          {look === -1 ? <Mascot mood={game.mood} /> : <Piece look={look} />}
        </span>
      ))}
      <small>Touche le bocal pour le secouer</small>
    </div>
  );
}

const ring = (count: number, distance: number, size: number) =>
  Array.from({ length: count }, (_, index) => {
    const angle = (index * 2 * Math.PI) / count - Math.PI / 2;

    return (
      <circle
        key={index}
        cx={(Math.cos(angle) * distance).toFixed(2)}
        cy={(Math.sin(angle) * distance).toFixed(2)}
        r={size}
      />
    );
  });

/** Each goal has its own silhouette, recognisable without its colour. */
function Piece({ look }: { look: number }) {
  return (
    <svg viewBox="-50 -50 100 100" aria-hidden className="vh-piece">
      {look === 0 && <circle r="49" />}
      {look === 1 && ring(3, 24, 26)}
      {look === 2 && <rect x="-46" y="-46" width="92" height="92" rx="26" />}
      {look === 3 && (
        <>
          {ring(8, 33, 16)}
          <circle r="34" />
        </>
      )}
      {look === 4 && <path d="M0-48Q12-14 48 0 12 14 0 48-12 14-48 0-12-14 0-48Z" />}
      {look === 5 && ring(4, 24, 25)}
      <circle r="10" cx="-12" cy="-12" className="vh-shine" />
    </svg>
  );
}
