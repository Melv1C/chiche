import { Award, History, Settings2, Undo2, UsersRound } from 'lucide-react';
import { useRef, useState, type PointerEvent } from 'react';

import { Mascot } from '@/features/mascot/components/mascot';

import { Sheet } from './bits';
import { Badges, Create, Detail, Friends, Me, hueOf, levelOf } from './pages';
import { actionOf, amountOf, isKept, statusOf, streakOf, type Game } from './store';

import './variant-g.css';

const TITLES: Record<string, string> = {
  friends: 'Amis',
  badges: 'Badges',
  me: 'Réglages',
  create: 'Nouvelle promesse',
};

/** The whole day is one flower: turn it, the petal at the top is the one you act on. */
export function VariantG({ game }: { game: Game }) {
  const { goals } = game;
  const count = goals.length + 1;
  const step = 360 / count;
  const [angle, setAngle] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [sheet, setSheet] = useState<string | null>(null);
  const dragRef = useRef<{ from: number; angle: number; moved: number } | null>(null);
  const index = ((Math.round(-angle / step) % count) + count) % count;
  const goal = index < goals.length ? goals[index] : undefined;

  const turnTo = (target: number) => {
    let delta = (((-target * step - angle) % 360) + 540) % 360;
    delta -= 180;
    setAngle(angle + delta);
  };

  const pointerAngle = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();

    return (
      (Math.atan2(
        event.clientY - box.top - box.height / 2,
        event.clientX - box.left - box.width / 2,
      ) *
        180) /
      Math.PI
    );
  };

  const release = () => {
    if (dragRef.current && dragRef.current.moved > 6) {
      setAngle(Math.round(angle / step) * step);
    }

    dragRef.current = null;
    setIsDragging(false);
  };

  return (
    <div className="vg" data-hue={goal ? hueOf(index) : 5}>
      <header>
        <div>
          <h1>{goal?.title ?? 'Une promesse de plus ?'}</h1>
          <p aria-live="polite">
            {goal
              ? game.lastLog?.id === goal.id
                ? game.line
                : statusOf(goal)
              : 'La fleur a encore de la place.'}
          </p>
        </div>
        <button type="button" aria-label="Réglages" onClick={() => setSheet('me')}>
          <Settings2 aria-hidden />
        </button>
      </header>

      <div
        className="vg-wheel"
        data-dragging={isDragging}
        onPointerDown={event => {
          dragRef.current = { from: pointerAngle(event), angle, moved: 0 };
        }}
        onPointerMove={event => {
          const drag = dragRef.current;

          if (!drag) {
            return;
          }

          const delta = ((pointerAngle(event) - drag.from + 540) % 360) - 180;

          drag.moved = Math.max(drag.moved, Math.abs(delta));

          if (drag.moved > 6) {
            event.currentTarget.setPointerCapture(event.pointerId);
            setIsDragging(true);
            setAngle(drag.angle + delta);
          }
        }}
        onPointerUp={release}
        onPointerCancel={release}
      >
        {[...goals, null].map((item, i) => {
          const turn = angle + i * step;

          return (
            <button
              key={item?.id ?? 'add'}
              type="button"
              className="vg-petal"
              data-hue={item ? hueOf(i) : undefined}
              aria-pressed={i === index}
              style={{
                width: `${Math.min(132, 760 / count)}px`,
                transform: `rotate(${turn}deg) translateY(-104px)`,
              }}
              onClick={() => turnTo(i)}
            >
              {item && <i style={{ height: `${levelOf(item) * 100}%` }} />}
              <span style={{ transform: `rotate(${-turn}deg)` }}>
                {item ? (
                  <>
                    <b>
                      {amountOf(item)}/{item.target}
                    </b>
                    {item.title}
                  </>
                ) : (
                  <>
                    <b>+</b>Ajouter
                  </>
                )}
              </span>
            </button>
          );
        })}
        <div className="vg-hub">
          <Mascot mood={game.mood} />
        </div>
      </div>

      <footer>
        <div className="vg-links">
          {goal && (
            <button type="button" onClick={() => setSheet(goal.id)}>
              <History aria-hidden size={18} /> {streakOf(goal) ?? 'Historique'}
            </button>
          )}
          {goal && game.lastLog?.id === goal.id && (
            <button type="button" onClick={game.undo}>
              <Undo2 aria-hidden size={18} /> Annuler
            </button>
          )}
        </div>
        <div className="vg-dock">
          <button type="button" className="vg-side" onClick={() => setSheet('friends')}>
            <UsersRound aria-hidden /> Amis
          </button>
          {goal?.kind === 'challenge' && isKept(goal) ? (
            <b className="vg-main">C’est fait</b>
          ) : (
            <button
              type="button"
              className="vg-main"
              onClick={() => (goal ? game.log(goal) : setSheet('create'))}
            >
              {goal ? actionOf(goal) : 'Promettre'}
            </button>
          )}
          <button type="button" className="vg-side" onClick={() => setSheet('badges')}>
            <Award aria-hidden /> Badges
          </button>
        </div>
      </footer>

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
                setAngle((-goals.length * 360) / (count + 1));
                setSheet(null);
              }}
            />
          )}
          {goals
            .filter(({ id }) => id === sheet)
            .map(item => (
              <Detail key={item.id} goal={item} game={game} />
            ))}
        </Sheet>
      )}
    </div>
  );
}
