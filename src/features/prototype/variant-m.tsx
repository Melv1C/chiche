import { Award, History, Settings2, Undo2, UsersRound } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import { Mascot } from '@/features/mascot/components/mascot';

import { Secondary, canLog, hueOf, levelOf, moodOf } from './pages';
import { actionOf, amountOf, isKept, statusOf, streakOf, type Game } from './store';
import { GoalShape, Shape } from './variant-d';

import './variant-m.css';

const PITCH = 118;

/** Long titles get smaller type, so that every goal fits its slat. */
const typeSize = (title: string) => Math.max(23, Math.min(43, 560 / title.length));

/** A drum that turns under the thumb: the slat in the middle is the one the big button acts on. */
export function VariantM({ game }: { game: Game }) {
  const { goals } = game;
  const drumRef = useRef<HTMLDivElement>(null);
  const shapeRef = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(0);
  const [sheet, setSheet] = useState<string | null>(null);
  const goal = current < goals.length ? goals[current] : undefined;
  const slats = [...goals, null];

  const turn = () => {
    const drum = drumRef.current;

    if (!drum) {
      return;
    }

    const position = drum.scrollTop / PITCH;

    drum.querySelectorAll<HTMLElement>('.vm-slat').forEach((slat, index) => {
      const distance = index - position;
      const bend = Math.max(-3.2, Math.min(3.2, distance));

      slat.style.transform = `translateY(${-bend * Math.abs(bend) * 11}px) rotateX(${bend * -25}deg) scale(${1 - Math.min(Math.abs(bend), 3) * 0.07})`;
      slat.style.zIndex = String(50 - Math.round(Math.abs(distance) * 10));
      slat.style.visibility = Math.abs(distance) > 3.3 ? 'hidden' : 'visible';
    });

    if (shapeRef.current) {
      shapeRef.current.style.transform = `rotate(${position * 60}deg)`;
    }

    setCurrent(Math.max(0, Math.min(goals.length, Math.round(position))));
  };

  useEffect(turn, [goals.length]);

  const goTo = (index: number) => {
    drumRef.current?.scrollTo({ top: index * PITCH, behavior: 'smooth' });
  };

  return (
    <div className="vm" data-hue={goal ? hueOf(current) : 5}>
      <div className="vm-back" aria-hidden>
        <div ref={shapeRef}>
          <div key={game.turn} className="vm-kick">
            {goal ? <GoalShape goal={goal} /> : <Shape count={6} filled={0} />}
          </div>
        </div>
      </div>

      <header>
        <p aria-live="polite">
          {goal
            ? game.lastLog?.id === goal.id
              ? game.line
              : statusOf(goal)
            : 'Encore une ? Tu es sûr de toi ?'}
        </p>
        <button type="button" aria-label="Réglages" onClick={() => setSheet('me')}>
          <Settings2 aria-hidden />
        </button>
      </header>

      <div className="vm-stage">
        <div ref={drumRef} className="vm-drum" onScroll={turn}>
          <ul>
            {slats.map((item, index) => (
              <li key={item?.id ?? 'add'} style={{ height: PITCH }}>
                <button
                  type="button"
                  className="vm-slat"
                  data-hue={item ? hueOf(index) : undefined}
                  aria-current={index === current ? 'true' : undefined}
                  onClick={() => goTo(index)}
                >
                  {item && <i style={{ width: `${levelOf(item) * 100}%` }} />}
                  <b style={{ fontSize: typeSize(item?.title ?? 'Nouvelle promesse') }}>
                    {item?.title ?? 'Nouvelle promesse'}
                  </b>
                  <span>{item ? `${amountOf(item)}/${item.target}` : '+'}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
        <div className="vm-rider" aria-hidden>
          <span key={`${current}-${game.turn}`}>
            <Mascot mood={goal ? moodOf(goal) : 'surprised'} />
          </span>
        </div>
      </div>

      <footer>
        <div className="vm-links">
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
        <div className="vm-dock">
          <button type="button" onClick={() => setSheet('friends')}>
            <UsersRound aria-hidden /> Amis
          </button>
          {goal && !canLog(goal) ? (
            <b className="vm-main">C’est fait</b>
          ) : (
            <button
              type="button"
              className="vm-main"
              data-done={goal ? goal.kind !== 'less' && isKept(goal) : false}
              onClick={() => (goal ? game.log(goal) : setSheet('create'))}
            >
              {goal ? actionOf(goal) : 'Promettre'}
            </button>
          )}
          <button type="button" onClick={() => setSheet('badges')}>
            <Award aria-hidden /> Badges
          </button>
        </div>
      </footer>
      <Secondary
        sheet={sheet}
        game={game}
        onClose={() => setSheet(null)}
        onCreate={() => goTo(goals.length)}
      />
    </div>
  );
}
