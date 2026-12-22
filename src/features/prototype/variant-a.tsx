import { Check, History, Plus, Undo2 } from 'lucide-react';
import { useRef, useState } from 'react';

import { Mascot } from '@/features/mascot/components/mascot';
import { limitMood } from '@/features/mascot/lib/mood';

import { Choice, Corrections, Reactions, Settings, Sheet, Stepper } from './bits';
import {
  BADGES,
  EMPTY_DRAFT,
  FRIENDS,
  IDEAS,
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

import './variant-a.css';

const COLORS = ['sky', 'orange', 'pink', 'green', 'yellow', 'lilac'];
const TABS = ['Ma journée', 'Amis', 'Moi'] as const;

/** One goal per screen. The whole screen is the progress bar, and the only big button logs. */
export function VariantA({ game }: { game: Game }) {
  const [tab, setTab] = useState<(typeof TABS)[number]>('Ma journée');
  const [opened, setOpened] = useState<string | null>(null);
  const goal = game.goals.find(({ id }) => id === opened);

  return (
    <div className="va">
      <nav aria-label="Navigation principale">
        {TABS.map(name => (
          <button
            key={name}
            type="button"
            aria-current={tab === name ? 'page' : undefined}
            onClick={() => setTab(name)}
          >
            {name}
          </button>
        ))}
      </nav>
      {tab === 'Ma journée' && <Day game={game} onOpen={setOpened} />}
      {tab === 'Amis' && <Friends game={game} />}
      {tab === 'Moi' && <Me game={game} onOpen={setOpened} />}
      {goal && (
        <Sheet title={goal.title} onClose={() => setOpened(null)}>
          <p>
            {promiseOf(goal)}. {goal.isPrivate ? 'Visible par toi seul.' : 'Visible par tes amis.'}
          </p>
          {goal.streak > 0 && (
            <p className="va-facts">
              <b>{streakOf(goal)}</b>
              <span>Record : {goal.record}</span>
              <span>Jokers restants : {goal.jokers}</span>
            </p>
          )}
          <h3>Corriger un jour</h3>
          <Corrections goal={goal} game={game} />
        </Sheet>
      )}
    </div>
  );
}

function Day({ game, onOpen }: { game: Game; onOpen: (id: string) => void }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(0);
  const { goals } = game;

  const show = (index: number) => {
    const track = trackRef.current;

    track?.scrollTo({ left: index * track.clientWidth, behavior: 'smooth' });
  };

  const labels = [...goals.map(({ title }) => title), 'Bilan du jour', 'Nouvelle promesse'];

  return (
    <>
      <div className="va-steps">
        {labels.map((label, index) => (
          <button
            key={label}
            type="button"
            aria-label={label}
            aria-current={index === current ? 'step' : undefined}
            onClick={() => show(index)}
          >
            <span data-done={index < goals.length && isKept(goals[index])}>
              {index === labels.length - 1 && <Plus aria-hidden size={14} strokeWidth={4} />}
              {index < goals.length && !isTodo(goals[index]) && isKept(goals[index]) && (
                <Check aria-hidden size={12} strokeWidth={5} />
              )}
            </span>
          </button>
        ))}
      </div>
      <div
        ref={trackRef}
        className="va-track"
        onScroll={({ currentTarget }) => {
          setCurrent(Math.round(currentTarget.scrollLeft / currentTarget.clientWidth));
        }}
      >
        {goals.map((goal, index) => (
          <GoalScreen
            key={goal.id}
            goal={goal}
            game={game}
            color={COLORS[index % COLORS.length]}
            onOpen={() => onOpen(goal.id)}
          />
        ))}
        <Recap game={game} onShow={show} />
        <Create
          game={game}
          onDone={() => {
            requestAnimationFrame(() => show(goals.length));
          }}
        />
      </div>
    </>
  );
}

function GoalScreen({
  goal,
  game,
  color,
  onOpen,
}: {
  goal: Goal;
  game: Game;
  color: string;
  onOpen: () => void;
}) {
  const amount = amountOf(goal);
  const share = Math.min(amount / goal.target, 1);
  const level = goal.kind === 'less' ? 1 - share : share;
  const wasLogged = game.lastLog?.id === goal.id;
  const isDone = goal.kind !== 'less' && isKept(goal);

  const mood =
    limitMood({ direction: goal.kind === 'less' ? 'less' : 'more', target: goal.target }, amount) ??
    (isDone ? 'proud' : wasLogged ? 'surprised' : amount === 0 ? 'sulking' : 'mocking');

  return (
    <section className="va-card" data-color={color} aria-label={goal.title}>
      <div className="va-level" style={{ height: `${30 + level * 36}%` }}>
        <div className="va-rider">
          <Mascot mood={mood} />
        </div>
      </div>
      <div className="va-top">
        <h1>{goal.title}</h1>
        <p aria-live="polite">{wasLogged ? game.line : promiseOf(goal)}</p>
        {goal.group.length > 0 && (
          <p className="va-group">
            {goal.group.map(({ name, amount: theirs }) => (
              <span key={name}>
                {name} {theirs}/{goal.target}
              </span>
            ))}
          </p>
        )}
      </div>
      <div className="va-bottom">
        <p className="va-count">
          <b>{amount}</b> sur {goal.target}
        </p>
        <p className="va-status">{statusOf(goal)}</p>
        {isDone && goal.kind === 'challenge' ? null : (
          <button type="button" className="va-main" onClick={() => game.log(goal)}>
            {actionOf(goal)}
          </button>
        )}
        <div className="va-row">
          <button type="button" onClick={onOpen}>
            <History aria-hidden size={18} /> Historique
          </button>
          {wasLogged && (
            <button type="button" onClick={game.undo}>
              <Undo2 aria-hidden size={18} /> Annuler
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

function Recap({ game, onShow }: { game: Game; onShow: (index: number) => void }) {
  const left = game.goals.filter(isTodo);

  return (
    <section className="va-card va-recap" aria-label="Bilan du jour">
      <h1>{left.length === 0 ? 'Tout est fait.' : `Encore ${left.length} à faire`}</h1>
      <ul>
        {game.goals.map((goal, index) => (
          <li key={goal.id}>
            <button
              type="button"
              data-color={COLORS[index % COLORS.length]}
              onClick={() => onShow(index)}
            >
              <b>{goal.title}</b>
              <span>{statusOf(goal)}</span>
            </button>
          </li>
        ))}
      </ul>
      <div className="va-recap-mascot">
        <Mascot mood={left.length === 0 ? 'proud' : 'mocking'} />
      </div>
    </section>
  );
}

function Create({ game, onDone }: { game: Game; onDone: () => void }) {
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
  const set = (values: Partial<Draft>) => setDraft(current => ({ ...current, ...values }));

  return (
    <section className="va-card va-create" data-color="lilac" aria-label="Nouvelle promesse">
      <form
        onSubmit={event => {
          event.preventDefault();
          game.create(draft);
          setDraft(EMPTY_DRAFT);
          onDone();
        }}
      >
        <h1>Tu promets quoi ?</h1>
        <input
          className="p-text"
          aria-label="Ta promesse"
          placeholder="Faire du sport"
          value={draft.title}
          onChange={event => set({ title: event.target.value })}
        />
        <Choice
          legend="Le principe"
          value={draft.kind}
          options={[
            { value: 'more', label: 'En faire plus' },
            { value: 'less', label: 'En faire moins' },
            { value: 'challenge', label: 'Défi 30 jours' },
          ]}
          onChange={kind => set({ kind })}
        />
        <div className="va-amount">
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
            legend="À quel rythme ?"
            value={draft.rhythm}
            options={[
              { value: 'daily', label: 'Par jour' },
              { value: 'weekly', label: 'Par semaine' },
              { value: 'yearly', label: 'Par an' },
            ]}
            onChange={rhythm => set({ rhythm })}
          />
        )}
        <button type="submit" className="va-main">
          Chiche !
        </button>
        <p className="va-ideas">
          Pas d’idée ?
          {IDEAS.slice(0, 2).map(idea => (
            <button key={idea.title} type="button" onClick={() => setDraft(idea)}>
              {idea.title}
            </button>
          ))}
        </p>
      </form>
    </section>
  );
}

function Friends({ game }: { game: Game }) {
  return (
    <div className="va-page">
      {game.events.map((event, index) => (
        <article key={event.id} className="va-event" data-color={COLORS[(index + 1) % 6]}>
          <p>
            <b>{event.name}</b> {event.text}
          </p>
          <small>{event.when}</small>
          <Reactions event={event} game={game} />
        </article>
      ))}
      <h2>Tes {FRIENDS.length} amis</h2>
      <ul className="va-friends">
        {FRIENDS.map(({ name, goals }) => (
          <li key={name}>
            <b>{name}</b>
            {goals.map(({ title, amount, target }) => (
              <span key={title}>
                {title} : {amount} sur {target}
              </span>
            ))}
          </li>
        ))}
      </ul>
      <button type="button" className="va-main">
        Inviter un ami
      </button>
    </div>
  );
}

function Me({ game, onOpen }: { game: Game; onOpen: (id: string) => void }) {
  return (
    <div className="va-page">
      <h2>Mes promesses</h2>
      <ul className="va-list">
        {game.goals.map((goal, index) => (
          <li key={goal.id}>
            <button
              type="button"
              data-color={COLORS[index % COLORS.length]}
              onClick={() => onOpen(goal.id)}
            >
              <b>{goal.title}</b>
              <span>{streakOf(goal) ?? statusOf(goal)}</span>
            </button>
          </li>
        ))}
      </ul>
      <h2>Mes badges</h2>
      <ul className="va-badges">
        {BADGES.map(({ name, mark, how, isWon }) => (
          <li key={name} data-won={isWon}>
            <i aria-hidden>{mark}</i>
            <b>{name}</b>
            <span>{isWon ? 'Gagné' : how}</span>
          </li>
        ))}
      </ul>
      <h2>Réglages</h2>
      <Settings />
    </div>
  );
}
