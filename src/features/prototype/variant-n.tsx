import { History, Undo2 } from 'lucide-react';
import { useEffect, useRef, useState, type CSSProperties } from 'react';

import { Mascot } from '@/features/mascot/components/mascot';

import { Links, Secondary, canLog, hueOf, levelOf, moodOf } from './pages';
import { actionOf, amountOf, isKept, isTodo, statusOf, streakOf, type Game } from './store';

import './variant-n.css';

interface Bubble {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
}

/** Bubbles that crowd together: the chosen one swells, the others make room. Their size follows their number. */
export function VariantN({ game }: { game: Game }) {
  const { goals } = game;
  const tankRef = useRef<HTMLDivElement>(null);
  const bubblesRef = useRef<Bubble[]>([]);
  const goalsRef = useRef(goals);
  const pickedRef = useRef<string | null>(null);
  const heldRef = useRef<{ id: string; moved: boolean; x: number; y: number } | null>(null);
  const [picked, setPicked] = useState<string | null>(goals.length === 1 ? goals[0].id : null);
  const [sheet, setSheet] = useState<string | null>(null);
  const goal = goals.find(({ id }) => id === picked);
  const left = goals.filter(isTodo).length;

  useEffect(() => {
    goalsRef.current = goals;
    pickedRef.current = picked;
  }, [goals, picked]);

  useEffect(() => {
    let frame = 0;
    const isStill = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const step = (width: number, height: number) => {
      const items = goalsRef.current;
      const chosen = pickedRef.current;
      const weights = items.map(item => (isTodo(item) ? 1.35 : item.kind === 'less' ? 1 : 0.8));
      const biggest = Math.min(width * 0.37, items.length > 10 ? 122 : 150);
      const room = width * height * 0.66 - (chosen ? Math.PI * biggest ** 2 : 0);
      const sum = weights.reduce(
        (total, weight, index) => total + (items[index].id === chosen ? 0 : weight),
        0,
      );

      bubblesRef.current = items.map(
        (item, index) =>
          bubblesRef.current.find(({ id }) => id === item.id) ?? {
            id: item.id,
            x: width / 2 + Math.cos(index * 2.4) * (40 + index * 9),
            y: height / 2 + Math.sin(index * 2.4) * (60 + index * 14),
            vx: 0,
            vy: 0,
            r: 4,
          },
      );

      const bubbles = bubblesRef.current;

      bubbles.forEach((bubble, index) => {
        const isChosen = bubble.id === chosen;
        const wanted = isChosen
          ? biggest
          : Math.min(biggest * 0.86, Math.sqrt((room * weights[index]) / sum / Math.PI));
        const pull = isChosen ? 0.02 : 0.0016;

        bubble.r += (wanted - bubble.r) * 0.12;
        bubble.vx += (width / 2 - bubble.x) * pull;
        bubble.vy += (height / 2 - bubble.y) * pull * 0.7;
        bubble.vx *= isChosen ? 0.8 : 0.93;
        bubble.vy *= isChosen ? 0.8 : 0.93;

        if (heldRef.current?.id !== bubble.id) {
          bubble.x += bubble.vx;
          bubble.y += bubble.vy;
        }
      });

      for (let pass = 0; pass < 8; pass += 1) {
        for (let i = 0; i < bubbles.length; i += 1) {
          const a = bubbles[i];

          for (let j = i + 1; j < bubbles.length; j += 1) {
            const b = bubbles[j];
            const dx = b.x - a.x || 0.1;
            const dy = b.y - a.y || 0.1;
            const distance = Math.hypot(dx, dy);
            const overlap = a.r + b.r + 3 - distance;

            if (overlap > 0) {
              const share =
                a.id === chosen ? 0 : b.id === chosen ? 1 : b.r ** 2 / (a.r ** 2 + b.r ** 2);
              const nx = (dx / distance) * overlap * 0.5;
              const ny = (dy / distance) * overlap * 0.5;

              a.x -= nx * share;
              a.y -= ny * share;
              b.x += nx * (1 - share);
              b.y += ny * (1 - share);
              a.vx -= nx * share * 0.04;
              a.vy -= ny * share * 0.04;
              b.vx += nx * (1 - share) * 0.04;
              b.vy += ny * (1 - share) * 0.04;
            }
          }

          a.x = Math.min(Math.max(a.x, a.r + 2), width - a.r - 2);
          a.y = Math.min(Math.max(a.y, a.r + 2), height - a.r - 2);
        }
      }
    };

    const draw = () => {
      const tank = tankRef.current;

      if (tank) {
        for (let i = 0; i < (isStill ? 80 : 1); i += 1) {
          step(tank.clientWidth, tank.clientHeight);
        }

        for (const { id, x, y, r } of bubblesRef.current) {
          const element = tank.querySelector<HTMLElement>(`[data-bubble='${id}']`);

          if (element) {
            element.style.width = `${r * 2}px`;
            element.style.height = `${r * 2}px`;
            element.style.transform = `translate(${x - r}px, ${y - r}px)`;
            element.style.setProperty('--r', `${r}px`);
          }
        }
      }

      frame = requestAnimationFrame(draw);
    };

    draw();

    return () => cancelAnimationFrame(frame);
  }, []);

  const log = () => {
    if (!goal) {
      return;
    }

    const center = bubblesRef.current.find(({ id }) => id === goal.id);

    for (const bubble of bubblesRef.current) {
      if (center && bubble !== center) {
        const dx = bubble.x - center.x;
        const dy = bubble.y - center.y;
        const distance = Math.hypot(dx, dy) || 1;

        bubble.vx += (dx / distance) * 13;
        bubble.vy += (dy / distance) * 13;
      }
    }

    game.log(goal);
  };

  return (
    <div className="vn">
      <header>
        <h1 aria-live="polite">
          {goal
            ? game.lastLog?.id === goal.id
              ? game.line
              : statusOf(goal)
            : left === 0
              ? 'Tout est plein. Bravo.'
              : `${left} à remplir`}
        </h1>
      </header>

      <div
        ref={tankRef}
        className="vn-tank"
        onClick={event => {
          if (event.target === event.currentTarget && goals.length > 1) {
            setPicked(null);
          }
        }}
      >
        {goals.map((item, index) => {
          const isPicked = item.id === picked;
          const isDone = item.kind !== 'less' && isKept(item);

          return (
            <button
              key={item.id}
              type="button"
              className="vn-bubble"
              data-bubble={item.id}
              data-hue={hueOf(index)}
              data-done={isDone}
              aria-pressed={isPicked}
              style={
                {
                  '--level': item.kind !== 'less' && isKept(item) ? 1.12 : levelOf(item) * 0.84,
                  '--delay': `${index * -0.7}s`,
                  '--long': Math.max(...item.title.split(/[\s-]/u).map(word => word.length), 6),
                } as CSSProperties
              }
              onPointerDown={event => {
                event.currentTarget.setPointerCapture(event.pointerId);
                heldRef.current = { id: item.id, moved: false, x: event.clientX, y: event.clientY };
              }}
              onPointerMove={event => {
                const held = heldRef.current;
                const box = tankRef.current?.getBoundingClientRect();
                const bubble = bubblesRef.current.find(({ id }) => id === item.id);

                if (!held || !box || !bubble) {
                  return;
                }

                held.moved ||= Math.hypot(event.clientX - held.x, event.clientY - held.y) > 8;

                if (held.moved) {
                  bubble.x = event.clientX - box.left;
                  bubble.y = event.clientY - box.top;
                  bubble.vx = event.movementX * 0.7;
                  bubble.vy = event.movementY * 0.7;
                }
              }}
              onPointerCancel={() => {
                heldRef.current = null;
              }}
              onClick={() => {
                const wasDragged = heldRef.current?.moved;

                heldRef.current = null;

                if (!wasDragged) {
                  setPicked(isPicked && goals.length > 1 ? null : item.id);
                }
              }}
            >
              <span className="vn-glass">
                <i />
              </span>
              {isPicked && (
                <span className="vn-swimmer">
                  <Mascot mood={moodOf(item)} />
                </span>
              )}
              <span className="vn-label">
                <b>{item.title}</b>
                <span>
                  {amountOf(item)}/{item.target}
                </span>
              </span>
              {game.lastLog?.id === item.id && (
                <span key={game.turn} className="vn-fizz">
                  {Array.from({ length: 12 }, (_, spark) => (
                    <em key={spark} style={{ rotate: `${spark * 30}deg` }} />
                  ))}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="vn-dock" data-open={goal !== undefined}>
        {goal ? (
          <>
            {canLog(goal) ? (
              <button type="button" className="vn-main" onClick={log}>
                {actionOf(goal)}
              </button>
            ) : (
              <b className="vn-main">C’est fait</b>
            )}
            <div>
              <button type="button" onClick={() => setSheet(goal.id)}>
                <History aria-hidden size={18} /> {streakOf(goal) ?? 'Historique'}
              </button>
              {game.lastLog?.id === goal.id && (
                <button type="button" onClick={game.undo}>
                  <Undo2 aria-hidden size={18} /> Annuler
                </button>
              )}
            </div>
          </>
        ) : (
          <p>Touche une bulle pour la remplir</p>
        )}
      </div>
      <Links onOpen={setSheet} />
      <Secondary sheet={sheet} game={game} onClose={() => setSheet(null)} onCreate={setPicked} />
    </div>
  );
}
