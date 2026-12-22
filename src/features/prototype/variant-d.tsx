import { Award, House, Plus, UserRound, UsersRound, type LucideIcon } from 'lucide-react';
import { useState } from 'react';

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
  type Draft,
  type Game,
  type Goal,
} from './store';

import './variant-d.css';

const TILES = ['blue', 'yellow', 'pink', 'green', 'red', 'violet'];

const TABS: { id: string; label: string; Icon: LucideIcon }[] = [
  { id: 'home', label: 'Accueil', Icon: House },
  { id: 'friends', label: 'Amis', Icon: UsersRound },
  { id: 'create', label: 'Ajouter', Icon: Plus },
  { id: 'badges', label: 'Badges', Icon: Award },
  { id: 'me', label: 'Profil', Icon: UserRound },
];

/** A toy board: each goal is a shape with one petal per unit to do. Everything holds on one screen. */
export function VariantD({ game }: { game: Game }) {
  const [tab, setTab] = useState('home');
  const [opened, setOpened] = useState<string | null>(null);
  const index = game.goals.findIndex(({ id }) => id === opened);
  const goal = index === -1 ? undefined : game.goals[index];
  const left = game.goals.filter(isTodo).length;

  return (
    <div className="vd">
      <div className="vd-scroll">
        {tab === 'home' && (
          <>
            <header>
              <div>
                <h1>{left === 0 ? 'Tout est fait' : `${left} à finir`}</h1>
                <p aria-live="polite">{game.line}</p>
              </div>
              <span key={game.turn} className="vd-mascot">
                <Mascot mood={game.mood} />
              </span>
            </header>
            <ul className="vd-board">
              {game.goals.map((item, i) => (
                <Tile
                  key={item.id}
                  goal={item}
                  game={game}
                  tint={TILES[i % TILES.length]}
                  onOpen={() => setOpened(item.id)}
                />
              ))}
            </ul>
          </>
        )}
        {tab === 'friends' && <Friends game={game} />}
        {tab === 'create' && (
          <Create
            onCreate={draft => {
              game.create(draft);
              setTab('home');
            }}
          />
        )}
        {tab === 'badges' && (
          <>
            <h1>4 badges sur 8</h1>
            <ul className="vd-badges">
              {BADGES.map(({ name, mark, how, isWon }, i) => (
                <li key={name} data-tint={isWon ? TILES[i % 6] : undefined}>
                  <span>
                    <Shape count={5 + (i % 4)} filled={isWon ? 9 : 0} />
                    <i aria-hidden>{mark}</i>
                  </span>
                  <b>{name}</b>
                  <small>{isWon ? 'Gagné' : how}</small>
                </li>
              ))}
            </ul>
          </>
        )}
        {tab === 'me' && (
          <>
            <h1>Camille</h1>
            <Settings />
          </>
        )}
      </div>

      <nav aria-label="Navigation principale">
        {TABS.map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            aria-current={tab === id ? 'page' : undefined}
            data-main={id === 'create'}
            onClick={() => setTab(id)}
          >
            <span>
              <Icon aria-hidden size={24} strokeWidth={2.75} />
            </span>
            {label}
          </button>
        ))}
      </nav>

      {goal && (
        <Sheet title={goal.title} onClose={() => setOpened(null)}>
          <div className="vd-detail" data-tint={TILES[index % TILES.length]}>
            <GoalShape goal={goal} />
            <div>
              <b>{streakOf(goal) ?? statusOf(goal)}</b>
              <p>{promiseOf(goal)}</p>
              {goal.record > 0 && (
                <p>
                  Record : {goal.record}. Jokers : {goal.jokers}.
                </p>
              )}
              <p>{goal.isPrivate ? 'Visible par toi seul' : 'Visible par tes amis'}</p>
            </div>
          </div>
          {goal.rhythm === 'daily' && (
            <ul
              className="vd-week"
              data-tint={TILES[index % TILES.length]}
              aria-label="7 derniers jours"
            >
              {DAYS.map((day, i) => (
                <li key={day.name} data-today={i === TODAY}>
                  <GoalShape goal={goal} day={i} />
                  {day.short}
                </li>
              ))}
            </ul>
          )}
          {goal.group.length > 0 && (
            <ul className="vd-week" data-tint={TILES[index % TILES.length]}>
              {goal.group.map(({ name, amount }) => (
                <li key={name}>
                  <Shape count={goal.target} filled={amount} />
                  {name}
                </li>
              ))}
            </ul>
          )}
          <h3>Corriger un jour</h3>
          <Corrections goal={goal} game={game} />
        </Sheet>
      )}
    </div>
  );
}

function Tile({
  goal,
  game,
  tint,
  onOpen,
}: {
  goal: Goal;
  game: Game;
  tint: string;
  onOpen: () => void;
}) {
  const wasLogged = game.lastLog?.id === goal.id;
  const isDone = goal.kind === 'challenge' && isKept(goal);

  return (
    <li className="vd-tile" data-tint={tint}>
      <button type="button" className="vd-open" onClick={onOpen}>
        <b>{goal.title}</b>
        <small>{statusOf(goal)}</small>
      </button>
      <GoalShape goal={goal} />
      <div className="vd-tile-actions">
        {wasLogged && (
          <button type="button" className="vd-undo" onClick={game.undo}>
            Annuler
          </button>
        )}
        {!isDone && (
          <button
            type="button"
            className="vd-log"
            aria-label={`${actionOf(goal)} : ${goal.title}`}
            onClick={() => game.log(goal)}
          >
            {goal.kind === 'challenge' ? 'C’est fait' : actionOf(goal)}
          </button>
        )}
      </div>
    </li>
  );
}

export function GoalShape({ goal, day = TODAY }: { goal: Goal; day?: number }) {
  const amount = amountOf(goal, day);

  if (goal.challenge && day === TODAY) {
    const { length, done } = goal.challenge;

    return <Shape count={length} filled={done + (isKept(goal) ? 1 : 0)} mark={goal.target} />;
  }

  return goal.kind === 'less' ? (
    <Shape count={goal.target} filled={goal.target - amount} />
  ) : (
    <Shape
      count={goal.challenge ? 1 : goal.target}
      filled={goal.challenge ? Number(amount > 0) : amount}
    />
  );
}

/** One petal per unit up to 8, one ray per unit beyond. */
export function Shape({ count, filled, mark }: { count: number; filled: number; mark?: number }) {
  const total = Math.min(count, 30);
  const full = Math.round((filled / count) * total);
  const isRays = total > 8;
  const spread = total === 1 ? 0 : total === 2 ? 23 : total === 3 ? 25 : 29;
  const size = total === 1 ? 44 : total === 2 ? 23 : spread * Math.sin(Math.PI / total) * 1.12;

  return (
    <svg viewBox="-50 -50 100 100" aria-hidden className="vd-shape">
      {Array.from({ length: total }, (_, index) => (
        <g key={index} transform={`rotate(${(index * 360) / total})`} data-on={index < full}>
          {isRays ? (
            <rect x={-110 / total} y="-48" width={220 / total} height="27" rx={110 / total} />
          ) : (
            <ellipse cy={-spread} rx={size} ry={total > 3 ? 20 : size} />
          )}
        </g>
      ))}
      {total > 3 && !isRays && <circle r="11" className="vd-core" />}
      {mark !== undefined && (
        <text y="8" textAnchor="middle" fontSize="23">
          {mark}
        </text>
      )}
    </svg>
  );
}

function Friends({ game }: { game: Game }) {
  return (
    <>
      <h1>Amis</h1>
      <ul className="vd-friends">
        {FRIENDS.map(({ name, goals }, i) => (
          <li key={name} data-tint={TILES[(i + 3) % 6]}>
            <b>{name}</b>
            {goals.map(({ title, amount, target }) => {
              const isLimit = title.startsWith('Moins');

              return (
                <span key={title}>
                  <Shape count={target} filled={isLimit ? Math.max(target - amount, 0) : amount} />
                  <small>
                    {title}
                    <br />
                    {amount} sur {target}
                  </small>
                </span>
              );
            })}
          </li>
        ))}
      </ul>
      <button type="button" className="vd-wide">
        Inviter un ami
      </button>
      <h2>Ça s’est passé</h2>
      {game.events.map(event => (
        <article key={event.id} className="vd-event">
          <p>
            <b>{event.name}</b> {event.text} <small>{event.when}</small>
          </p>
          <Reactions event={event} game={game} />
        </article>
      ))}
    </>
  );
}

function Create({ onCreate }: { onCreate: (draft: Draft) => void }) {
  const [draft, setDraft] = useState<Draft>({ ...EMPTY_DRAFT, target: 5 });
  const set = (values: Partial<Draft>) => setDraft(current => ({ ...current, ...values }));

  return (
    <form
      className="vd-create"
      onSubmit={event => {
        event.preventDefault();
        onCreate(draft);
      }}
    >
      <h1>Je promets de</h1>
      <input
        className="p-text"
        aria-label="Ta promesse"
        placeholder="faire du sport"
        value={draft.title}
        onChange={event => set({ title: event.target.value })}
      />
      <div className="vd-preview" data-tint="violet">
        <Shape
          count={draft.kind === 'challenge' ? 30 : draft.target}
          filled={draft.kind === 'less' ? draft.target : Math.ceil(draft.target / 2)}
          mark={draft.kind === 'challenge' ? draft.target : undefined}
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
      </div>
      <Choice
        legend="Ce nombre, c’est"
        value={draft.kind}
        options={[
          { value: 'more', label: 'Au moins' },
          { value: 'less', label: 'Au plus' },
          { value: 'challenge', label: 'Un défi' },
        ]}
        onChange={kind => set({ kind })}
      />
      {draft.kind !== 'challenge' && (
        <Choice
          legend="Rythme"
          value={draft.rhythm}
          options={[
            { value: 'daily', label: 'Par jour' },
            { value: 'weekly', label: 'Semaine' },
            { value: 'yearly', label: 'Année' },
          ]}
          onChange={rhythm => set({ rhythm })}
        />
      )}
      <Choice
        legend="Avec qui ?"
        value={draft.friends.length > 0 ? 'group' : draft.isPrivate ? 'private' : 'solo'}
        options={[
          { value: 'solo', label: 'Solo' },
          { value: 'group', label: 'En groupe' },
          { value: 'private', label: 'En secret' },
        ]}
        onChange={value =>
          set({ isPrivate: value === 'private', friends: value === 'group' ? ['Inès', 'Tom'] : [] })
        }
      />
      <button type="submit" className="vd-wide">
        Chiche !
      </button>
    </form>
  );
}
