import { Award, Plus, Settings2, UsersRound } from 'lucide-react';
import { useState } from 'react';

import type { Mood } from '@/features/mascot/lib/mood';

import { Choice, Corrections, Reactions, Settings, Sheet, Stepper } from './bits';

import './pages.css';
import {
  BADGES,
  EMPTY_DRAFT,
  FRIENDS,
  IDEAS,
  amountOf,
  isKept,
  promiseOf,
  streakOf,
  type Draft,
  type Game,
  type Goal,
} from './store';
import { Shape } from './variant-d';

/**
 * PROTOTYPE, second round (F to J). The round compares home screens and navigation, so the
 * secondary pages are the same in all five, in the colours and the type of each.
 */
export const hueOf = (index: number) => index % 6;

export const moodOf = (goal: Goal): Mood => {
  const amount = amountOf(goal);

  if (goal.kind === 'less') {
    return amount > goal.target ? 'sulking' : amount === goal.target ? 'warning' : 'mocking';
  }

  return isKept(goal) ? 'proud' : amount === 0 ? 'sulking' : 'mocking';
};

/** How full a goal looks, from 0 to 1. A limit starts full and empties. */
export const levelOf = (goal: Goal) => {
  const share = Math.min(amountOf(goal) / goal.target, 1);

  return goal.kind === 'less' ? 1 - share : share;
};

export function Detail({ goal, game }: { goal: Goal; game: Game }) {
  return (
    <div className="pg">
      <p>
        {promiseOf(goal)}. {goal.isPrivate ? 'Visible par toi seul.' : 'Visible par tes amis.'}
      </p>
      {streakOf(goal) && (
        <p className="pg-facts">
          <b>{streakOf(goal)}</b>
          {goal.record > 0 && <span>Record : {goal.record}</span>}
          {goal.record > 0 && <span>Jokers restants : {goal.jokers}</span>}
        </p>
      )}
      {goal.group.length > 0 && (
        <p className="pg-facts">
          {goal.group.map(({ name, amount }) => (
            <span key={name}>
              {name} : {amount} sur {goal.target}
            </span>
          ))}
        </p>
      )}
      <h3>Corriger un jour</h3>
      <Corrections goal={goal} game={game} />
    </div>
  );
}

export function Friends({ game }: { game: Game }) {
  return (
    <div className="pg">
      <ul className="pg-friends">
        {FRIENDS.map(({ name, goals }, index) => (
          <li key={name} data-hue={hueOf(index + 2)}>
            <b>{name}</b>
            {goals.map(({ title, amount, target }) => (
              <span key={title}>
                <Shape
                  count={target}
                  filled={title.startsWith('Moins') ? Math.max(target - amount, 0) : amount}
                />
                {title} {amount}/{target}
              </span>
            ))}
          </li>
        ))}
      </ul>
      <button type="button" className="pg-main">
        Inviter un ami
      </button>
      {game.events.map(event => (
        <article key={event.id}>
          <p>
            <b>{event.name}</b> {event.text} <small>{event.when}</small>
          </p>
          <Reactions event={event} game={game} />
        </article>
      ))}
    </div>
  );
}

export function Badges() {
  return (
    <ul className="pg-badges">
      {BADGES.map(({ name, mark, how, isWon }, index) => (
        <li key={name} data-hue={isWon ? hueOf(index) : undefined}>
          <span>
            <Shape count={5 + (index % 4)} filled={isWon ? 9 : 0} />
            <i aria-hidden>{mark}</i>
          </span>
          <b>{name}</b>
          <small>{isWon ? 'Gagné' : how}</small>
        </li>
      ))}
    </ul>
  );
}

export function Me() {
  return (
    <div className="pg">
      <Settings />
    </div>
  );
}

export function Create({ onCreate }: { onCreate: (draft: Draft) => void }) {
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
  const set = (values: Partial<Draft>) => setDraft(current => ({ ...current, ...values }));

  return (
    <form
      className="pg"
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
      <p className="pg-ideas">
        {IDEAS.map(idea => (
          <button key={idea.title} type="button" onClick={() => setDraft(idea)}>
            {idea.title}
          </button>
        ))}
      </p>
      <Choice
        legend="Le principe"
        value={draft.kind}
        options={[
          { value: 'more', label: 'Au moins' },
          { value: 'less', label: 'Au plus' },
          { value: 'challenge', label: 'Défi 30 jours' },
        ]}
        onChange={kind => set({ kind })}
      />
      <div className="pg-amount">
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
          legend="Rythme"
          value={draft.rhythm}
          options={[
            { value: 'daily', label: 'Par jour' },
            { value: 'weekly', label: 'Par semaine' },
            { value: 'yearly', label: 'Par an' },
          ]}
          onChange={rhythm => set({ rhythm })}
        />
      )}
      <button type="submit" className="pg-main">
        Chiche !
      </button>
    </form>
  );
}

const TITLES: Record<string, string> = {
  friends: 'Amis',
  badges: 'Badges',
  me: 'Réglages',
  create: 'Nouvelle promesse',
};

/** The sheet of a secondary page, or of the goal whose id is `sheet`. */
export function Secondary({
  sheet,
  game,
  onClose,
  onCreate,
}: {
  sheet: string | null;
  game: Game;
  onClose: () => void;
  onCreate?: (id: string) => void;
}) {
  const goal = game.goals.find(({ id }) => id === sheet);

  if (sheet === null) {
    return null;
  }

  return (
    <Sheet title={goal?.title ?? TITLES[sheet]} onClose={onClose}>
      {goal && <Detail goal={goal} game={game} />}
      {sheet === 'friends' && <Friends game={game} />}
      {sheet === 'badges' && <Badges />}
      {sheet === 'me' && <Me />}
      {sheet === 'create' && (
        <Create
          onCreate={draft => {
            const id = game.create(draft);

            onClose();
            onCreate?.(id);
          }}
        />
      )}
    </Sheet>
  );
}

const LINKS = [
  { id: 'friends', label: 'Amis', Icon: UsersRound },
  { id: 'create', label: 'Ajouter', Icon: Plus },
  { id: 'badges', label: 'Badges', Icon: Award },
  { id: 'me', label: 'Réglages', Icon: Settings2 },
];

export function Links({ onOpen }: { onOpen: (id: string) => void }) {
  return (
    <nav className="pg-links" aria-label="Navigation principale">
      {LINKS.map(({ id, label, Icon }) => (
        <button key={id} type="button" onClick={() => onOpen(id)}>
          <Icon aria-hidden size={23} strokeWidth={2.75} />
          {label}
        </button>
      ))}
    </nav>
  );
}

/** Whether the main button still has something to log. */
export const canLog = (goal: Goal) => !(goal.kind === 'challenge' && isKept(goal));
