import { Award, Lock, Plus, Settings2, Undo2, UsersRound } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import { Mascot } from '@/features/mascot/components/mascot';

import { Choice, Corrections, Reactions, Settings, Sheet, Stepper } from './bits';
import {
  BADGES,
  DAYS,
  EMPTY_DRAFT,
  FRIENDS,
  TODAY,
  actionOf,
  amountOf,
  isKept,
  isTodo,
  promiseOf,
  statusOf,
  streakOf,
  unitOf,
  type Draft,
  type Game,
  type Goal,
} from './store';

import './variant-e.css';

const TOKENS = ['#4cc3ff', '#ff8a3d', '#ff6fb5', '#4be08a', '#ffd23f', '#c9a6ff'];

const COMING: Record<number, string> = {
  12: 'Pompes : 37',
  15: 'Fin de semaine',
  17: 'Badge « 30 »',
  26: 'Fin du défi pompes',
};

const WEEKDAYS = ['dim', 'lun', 'mar', 'mer', 'jeu', 'ven', 'sam'];
const FIRST = 1;
const LAST = 31;
const STEP = 76;
/** The path swings from one side to the other: 4 tiles across, then back. */
const LANES = [14, 38, 62, 84, 62, 38];

const pointOf = (number: number) => ({
  x: LANES[(number - FIRST) % LANES.length],
  y: (LAST - number) * STEP + 60,
});

/** A board game: the month is the path, one space per day. The tray under it always acts on the chosen day. */
export function VariantE({ game }: { game: Game }) {
  const [day, setDay] = useState(TODAY);
  const [sheet, setSheet] = useState<string | null>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const number = DAYS[day].number;
  const opened = game.goals.find(({ id }) => id === sheet);
  const close = () => setSheet(null);
  const left = game.goals.filter(isTodo).length;

  useEffect(() => {
    const board = boardRef.current;

    board?.scrollTo({ top: pointOf(DAYS[TODAY].number).y - board.clientHeight * 0.56 });
  }, []);

  const numbers = Array.from({ length: LAST - FIRST + 1 }, (_, index) => FIRST + index);

  return (
    <div className="ve">
      <div ref={boardRef} className="ve-board">
        <div className="ve-path" style={{ height: (LAST - FIRST) * STEP + 130 }}>
          <svg
            aria-hidden
            viewBox={`0 0 100 ${(LAST - FIRST) * STEP + 130}`}
            preserveAspectRatio="none"
          >
            <polyline points={numbers.map(n => `${pointOf(n).x},${pointOf(n).y}`).join(' ')} />
          </svg>
          {numbers.map(n => {
            const index = DAYS.findIndex(item => item.number === n);
            const isOpen = index !== -1;
            const { x, y } = pointOf(n);
            const weekday = WEEKDAYS[(n - 1) % 7];

            return (
              <button
                key={n}
                type="button"
                className="ve-space"
                style={{ left: `${x}%`, top: y }}
                data-state={n > 10 ? 'coming' : isOpen ? 'open' : 'closed'}
                aria-pressed={isOpen ? index === day : undefined}
                disabled={!isOpen}
                aria-label={`${weekday} ${n} mars`}
                onClick={() => setDay(index)}
              >
                {isOpen ? (
                  <Wheel goals={game.goals} day={index} />
                ) : (
                  n < 10 && <Lock aria-hidden size={14} strokeWidth={3} />
                )}
                <b>{n}</b>
                {COMING[n] && <em data-side={x > 50 ? 'left' : 'right'}>{COMING[n]}</em>}
              </button>
            );
          })}
          <span
            className="ve-pawn"
            aria-hidden
            style={{ left: `${pointOf(number).x}%`, top: pointOf(number).y }}
          >
            <Mascot mood={day === TODAY ? game.mood : 'warning'} />
          </span>
        </div>
      </div>

      <h1 className="ve-title">
        {left === 0 ? 'Case validée' : 'Mars'}
        <small aria-live="polite">
          {left === 0 ? 'À demain. Si tu oses.' : `${left} à finir pour valider ta case`}
        </small>
      </h1>
      <nav aria-label="Navigation principale">
        <button type="button" onClick={() => setSheet('friends')}>
          <UsersRound aria-hidden /> Amis
        </button>
        <button type="button" onClick={() => setSheet('badges')}>
          <Award aria-hidden /> Badges
        </button>
        <button type="button" onClick={() => setSheet('settings')}>
          <Settings2 aria-hidden /> Réglages
        </button>
      </nav>

      <section className="ve-tray" aria-label="Le jour choisi">
        <header>
          <h2>{day === TODAY ? 'Aujourd’hui' : DAYS[day].name}</h2>
          {day === TODAY ? (
            game.lastLog && (
              <button type="button" onClick={game.undo}>
                <Undo2 aria-hidden size={18} /> Annuler
              </button>
            )
          ) : (
            <button type="button" onClick={() => setDay(TODAY)}>
              Revenir à aujourd’hui
            </button>
          )}
        </header>
        <ul>
          {game.goals.map((goal, index) => (
            <li key={goal.id} style={{ background: TOKENS[index % 6] }}>
              <button type="button" className="ve-name" onClick={() => setSheet(goal.id)}>
                <b>{goal.title}</b>
                <span>
                  {day === TODAY
                    ? statusOf(goal)
                    : `${goal.days[day]} ${unitOf(goal, goal.days[day])}`}
                </span>
              </button>
              {day === TODAY ? (
                goal.kind === 'challenge' && isKept(goal) ? (
                  <b className="ve-done">Fait</b>
                ) : (
                  <button
                    type="button"
                    className="ve-log"
                    aria-label={`${actionOf(goal)} : ${goal.title}`}
                    onClick={() => game.log(goal)}
                  >
                    {goal.kind === 'challenge' ? 'C’est fait' : actionOf(goal)}
                  </button>
                )
              ) : (
                <Stepper
                  value={goal.days[day]}
                  label={`${goal.title}, ${DAYS[day].name}`}
                  onChange={amount => game.setDay(goal.id, day, amount)}
                />
              )}
            </li>
          ))}
          <li className="ve-add">
            <button type="button" onClick={() => setSheet('create')}>
              <Plus aria-hidden strokeWidth={3} /> Nouvelle promesse
            </button>
          </li>
        </ul>
      </section>

      {opened && (
        <Sheet title={opened.title} onClose={close}>
          <p>
            {promiseOf(opened)}. {streakOf(opened)}.
            {opened.record > 0 && ` Record : ${opened.record}. Jokers restants : ${opened.jokers}.`}
          </p>
          {opened.group.length > 0 && (
            <p>
              {opened.group
                .map(({ name, amount }) => `${name} : ${amount} sur ${opened.target}`)
                .join(', ')}
            </p>
          )}
          <Corrections goal={opened} game={game} />
        </Sheet>
      )}
      {sheet === 'settings' && (
        <Sheet title="Réglages" onClose={close}>
          <Settings />
        </Sheet>
      )}
      {sheet === 'friends' && (
        <Sheet title="Amis" onClose={close}>
          <ul className="ve-friends">
            {FRIENDS.map(({ name, goals }, index) => (
              <li key={name}>
                <i style={{ background: TOKENS[index + 1] }}>{name[0]}</i>
                <span>
                  <b>{name}</b>
                  {goals
                    .map(({ title, amount, target }) => `${title} ${amount}/${target}`)
                    .join(', ')}
                </span>
              </li>
            ))}
          </ul>
          <button type="button" className="ve-wide">
            Inviter un ami
          </button>
          {game.events.map(event => (
            <article key={event.id}>
              <p>
                <b>{event.name}</b> {event.text}
              </p>
              <Reactions event={event} game={game} />
            </article>
          ))}
        </Sheet>
      )}
      {sheet === 'badges' && (
        <Sheet title="Badges" onClose={close}>
          <ul className="ve-badges">
            {BADGES.map(({ name, mark, how, isWon }, index) => (
              <li key={name} style={isWon ? { background: TOKENS[index] } : undefined}>
                <i aria-hidden>{mark}</i>
                <b>{name}</b>
                <span>{isWon ? 'Gagné' : how}</span>
              </li>
            ))}
          </ul>
        </Sheet>
      )}
      {sheet === 'create' && (
        <Sheet title="Nouvelle promesse" onClose={close}>
          <Create
            onCreate={draft => {
              game.create(draft);
              setDay(TODAY);
              close();
            }}
          />
        </Sheet>
      )}
    </div>
  );
}

/** One slice per goal that a day decides: coloured once kept. */
function Wheel({ goals, day }: { goals: Goal[]; day: number }) {
  const shown = goals
    .map((goal, index) => ({ goal, color: TOKENS[index % 6] }))
    .filter(({ goal }) => goal.rhythm === 'daily' || goal.days[day] > 0);
  const arc = 100 / shown.length;

  return (
    <svg viewBox="0 0 40 40" aria-hidden>
      {shown.map(({ goal, color }, index) => (
        <circle
          key={goal.id}
          cx="20"
          cy="20"
          r="16"
          pathLength="100"
          fill="none"
          strokeWidth="8"
          stroke={goal.rhythm !== 'daily' || isKept(goal, day) ? color : '#2a1470'}
          strokeDasharray={`${arc - 2.5} 100`}
          strokeDashoffset={-index * arc}
        />
      ))}
    </svg>
  );
}

function Create({ onCreate }: { onCreate: (draft: Draft) => void }) {
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
  const set = (values: Partial<Draft>) => setDraft(current => ({ ...current, ...values }));

  return (
    <form
      className="ve-create"
      onSubmit={event => {
        event.preventDefault();
        onCreate(draft);
      }}
    >
      <input
        className="p-text"
        aria-label="Ta promesse"
        placeholder="Faire du sport"
        value={draft.title}
        onChange={event => set({ title: event.target.value })}
      />
      <Choice
        legend="Règle du jeu"
        value={draft.kind}
        options={[
          { value: 'more', label: 'Au moins' },
          { value: 'less', label: 'Au plus' },
          { value: 'challenge', label: 'Défi de 30 cases' },
        ]}
        onChange={kind => set({ kind })}
      />
      <div>
        <Stepper
          value={draft.target}
          min={1}
          label="Quantité"
          onChange={target => set({ target })}
        />
        <input
          className="p-text"
          aria-label="Unité"
          value={draft.unit}
          onChange={event => set({ unit: event.target.value })}
        />
      </div>
      {draft.kind !== 'challenge' && (
        <Choice
          legend="À gagner"
          value={draft.rhythm}
          options={[
            { value: 'daily', label: 'Chaque jour' },
            { value: 'weekly', label: 'Chaque semaine' },
            { value: 'yearly', label: 'Dans l’année' },
          ]}
          onChange={rhythm => set({ rhythm })}
        />
      )}
      <button type="submit" className="ve-wide">
        Chiche !
      </button>
    </form>
  );
}
