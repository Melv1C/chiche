import { Award, CalendarDays, Shovel, Sprout, Undo2, UsersRound } from 'lucide-react';
import { useState } from 'react';

import { Mascot } from '@/features/mascot/components/mascot';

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
} from './store';

import './variant-b.css';

const TINTS = ['#ff5f9e', '#ffd02e', '#ff7a3d', '#a57bff', '#ff4d4d', '#ffffff'];

const PLACES = [
  { id: 'garden', label: 'Mon potager', Icon: Sprout },
  { id: 'friends', label: 'Mes voisins', Icon: UsersRound },
  { id: 'badges', label: 'Mes badges', Icon: Award },
] as const;

/** A garden: each goal is a plant that grows. Pick a plant, act in the panel under it. */
export function VariantB({ game }: { game: Game }) {
  const [place, setPlace] = useState<(typeof PLACES)[number]['id']>('garden');
  const [picked, setPicked] = useState(game.goals[0].id);
  const [sheet, setSheet] = useState<'days' | 'create' | 'settings' | null>(null);

  const index = game.goals.findIndex(({ id }) => id === picked);
  const goal = game.goals[index];
  const left = game.goals.filter(isTodo).length;
  const close = () => setSheet(null);

  return (
    <div className="vb">
      {place === 'garden' && (
        <>
          <header className="vb-sky">
            <span className="vb-sun" aria-hidden />
            <h1 aria-live="polite">{game.turn > 0 ? game.line : 'Salut Camille'}</h1>
            <p>
              {left === 0
                ? 'Tout a poussé pour aujourd’hui.'
                : `Mardi 10 mars. ${left} plantes ont soif.`}
            </p>
          </header>
          <div className="vb-field">
            <ul>
              {game.goals.map((item, i) => (
                <li key={item.id}>
                  <button
                    type="button"
                    className="vb-plot"
                    aria-pressed={item.id === picked}
                    onClick={() => setPicked(item.id)}
                  >
                    <Plant
                      look={LOOK_OF(item)}
                      amount={amountOf(item)}
                      target={item.target}
                      tint={TINTS[i % TINTS.length]}
                    />
                    <span className="vb-sign">
                      <b>{item.title}</b>
                      {amountOf(item)}/{item.target}
                    </span>
                  </button>
                </li>
              ))}
              <li>
                <button
                  type="button"
                  className="vb-plot vb-empty"
                  onClick={() => setSheet('create')}
                >
                  <Shovel aria-hidden size={38} strokeWidth={2.5} />
                  <span className="vb-sign">
                    <b>Nouvelle promesse</b>
                  </span>
                </button>
              </li>
              <li
                aria-hidden
                className="vb-walker"
                style={{
                  left: `${(index % 2) * 50 + 31}%`,
                  top: `${Math.floor(index / 2) * 128 + 34}px`,
                }}
              >
                <Mascot mood={game.mood} />
              </li>
            </ul>
          </div>
          <section className="vb-panel" aria-label={goal.title}>
            <div className="vb-panel-head">
              <div>
                <h2>{statusOf(goal)}</h2>
                <p>{streakOf(goal) ?? promiseOf(goal)}</p>
              </div>
              <button type="button" className="vb-small" onClick={() => setSheet('days')}>
                <CalendarDays aria-hidden size={18} /> Détails
              </button>
            </div>
            {goal.group.length > 0 && (
              <p>
                Avec{' '}
                {goal.group
                  .map(({ name, amount }) => `${name} (${amount}/${goal.target})`)
                  .join(' et ')}
              </p>
            )}
            <div className="vb-actions">
              {!(goal.kind === 'challenge' && isKept(goal)) && (
                <button
                  type="button"
                  className="vb-main"
                  data-slip={goal.kind === 'less'}
                  onClick={() => game.log(goal)}
                >
                  {actionOf(goal)}
                </button>
              )}
              {game.lastLog?.id === goal.id && (
                <button type="button" className="vb-small" onClick={game.undo}>
                  <Undo2 aria-hidden size={18} /> Annuler
                </button>
              )}
            </div>
          </section>
        </>
      )}

      {place === 'friends' && (
        <div className="vb-scroll">
          <h1>Mes voisins</h1>
          {FRIENDS.map(({ name, goals }) => (
            <article key={name} className="vb-neighbour">
              <div className="vb-strip">
                {goals.map(({ title, amount, target }, i) => (
                  <span key={title}>
                    <Plant
                      look={title.startsWith('Moins') ? 'tulip' : i === 0 ? 'stalk' : 'flower'}
                      amount={amount}
                      target={target}
                      tint={TINTS[(i + name.length) % 5]}
                    />
                    <small>
                      {title} {amount}/{target}
                    </small>
                  </span>
                ))}
              </div>
              <h2>{name}</h2>
              {game.events
                .filter(event => event.name === name)
                .slice(0, 1)
                .map(event => (
                  <div key={event.id} className="vb-news">
                    <p>
                      {event.text} <small>{event.when}</small>
                    </p>
                    <Reactions event={event} game={game} />
                  </div>
                ))}
            </article>
          ))}
          <button type="button" className="vb-main">
            Inviter un voisin
          </button>
        </div>
      )}

      {place === 'badges' && (
        <div className="vb-scroll vb-shed">
          <h1>Mes badges</h1>
          <ul>
            {BADGES.map(({ name, mark, how, isWon }) => (
              <li key={name} data-won={isWon}>
                <span className="vb-jar" aria-hidden>
                  <i>{mark}</i>
                </span>
                <b>{name}</b>
                <small>{isWon ? 'Récolté' : how}</small>
              </li>
            ))}
          </ul>
          <button type="button" className="vb-small" onClick={() => setSheet('settings')}>
            Réglages
          </button>
        </div>
      )}

      <nav aria-label="Navigation principale">
        {PLACES.map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            aria-current={place === id ? 'page' : undefined}
            onClick={() => setPlace(id)}
          >
            <Icon aria-hidden size={24} strokeWidth={2.5} />
            {label}
          </button>
        ))}
      </nav>

      {sheet === 'days' && (
        <Sheet title={goal.title} onClose={close}>
          <p>
            {promiseOf(goal)}. {goal.isPrivate ? 'Visible par toi seul.' : 'Visible par tes amis.'}
            {goal.streak > 0 && ` Record : ${goal.record}. Jokers restants : ${goal.jokers}.`}
          </p>
          <Corrections goal={goal} game={game} />
        </Sheet>
      )}
      {sheet === 'settings' && (
        <Sheet title="Réglages" onClose={close}>
          <Settings />
        </Sheet>
      )}
      {sheet === 'create' && (
        <Sheet title="Choisis une graine" onClose={close}>
          <SeedForm
            onPlant={draft => {
              setPicked(game.create(draft));
              close();
            }}
          />
        </Sheet>
      )}
    </div>
  );
}

const PACKETS: { look: Look; label: string; hint: string; values: Partial<Draft> }[] = [
  {
    look: 'flower',
    label: 'Chaque jour',
    hint: 'En faire plus',
    values: { kind: 'more', rhythm: 'daily' },
  },
  {
    look: 'stalk',
    label: 'Chaque semaine',
    hint: 'En faire plus',
    values: { kind: 'more', rhythm: 'weekly' },
  },
  {
    look: 'tree',
    label: 'Sur l’année',
    hint: 'Un grand total',
    values: { kind: 'more', rhythm: 'yearly' },
  },
  {
    look: 'tulip',
    label: 'Limite',
    hint: 'En faire moins',
    values: { kind: 'less', rhythm: 'daily' },
  },
];

function SeedForm({ onPlant }: { onPlant: (draft: Draft) => void }) {
  const [draft, setDraft] = useState<Draft>({ ...EMPTY_DRAFT, rhythm: 'daily' });
  const set = (values: Partial<Draft>) => setDraft(current => ({ ...current, ...values }));

  return (
    <form
      className="vb-form"
      onSubmit={event => {
        event.preventDefault();
        onPlant(draft);
      }}
    >
      <div className="vb-packets">
        {PACKETS.map(({ look, label, hint, values }, i) => (
          <button
            key={look}
            type="button"
            aria-pressed={draft.kind === values.kind && draft.rhythm === values.rhythm}
            onClick={() => set(values)}
          >
            <Plant look={look} amount={3} target={look === 'tulip' ? 6 : 3} tint={TINTS[i]} />
            <b>{label}</b>
            <small>{hint}</small>
          </button>
        ))}
      </div>
      <input
        className="p-text"
        aria-label="Ta promesse"
        placeholder={IDEAS[0].title}
        value={draft.title}
        onChange={event => set({ title: event.target.value })}
      />
      <div className="vb-amount">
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
      <Choice
        legend="Qui la voit ?"
        value={draft.isPrivate ? 'private' : 'public'}
        options={[
          { value: 'public', label: 'Mes amis' },
          { value: 'private', label: 'Moi seul' },
        ]}
        onChange={value => set({ isPrivate: value === 'private' })}
      />
      <button type="submit" className="vb-main">
        Chiche, je plante
      </button>
    </form>
  );
}

type Look = 'flower' | 'stalk' | 'tulip' | 'tree';

const LOOK_OF = ({ kind, rhythm }: Game['goals'][number]): Look => {
  if (kind === 'less') {
    return 'tulip';
  }

  return rhythm === 'yearly'
    ? 'tree'
    : rhythm === 'weekly' || kind === 'challenge'
      ? 'stalk'
      : 'flower';
};

const STEM = '#1c7a43';
const LEAF = '#35b45f';

function Plant({
  look,
  amount,
  target,
  tint,
}: {
  look: Look;
  amount: number;
  target: number;
  tint: string;
}) {
  const share = Math.min(amount / target, 1);
  const top = 100 - (18 + share * 58);
  const leaves = [84, 68, 52].filter(y => y > top + 8);

  return (
    <svg viewBox="0 0 100 116" aria-hidden className="vb-plant">
      <ellipse cx="50" cy="104" rx="44" ry="11" fill="#6b3a2a" />
      <ellipse cx="50" cy="101" rx="36" ry="7" fill="#8a4c36" />
      {look === 'tree' && (
        <>
          <path d="M44 102Q48 80 46 62h9Q53 82 57 102Z" fill="#6b3a2a" />
          <circle cx="50" cy="42" r="34" fill={LEAF} />
          <circle cx="28" cy="54" r="19" fill={LEAF} />
          <circle cx="73" cy="54" r="19" fill={LEAF} />
          {Array.from({ length: Math.min(amount, 12) }, (_, i) => (
            <circle key={i} cx={26 + ((i * 17) % 50)} cy={26 + ((i * 23) % 40)} r="6" fill={tint} />
          ))}
        </>
      )}
      {(look === 'flower' || look === 'stalk') && (
        <>
          <path
            d={`M50 102Q46 ${(102 + top) / 2} 50 ${top}`}
            stroke={STEM}
            strokeWidth="6"
            strokeLinecap="round"
            fill="none"
          />
          {leaves.map((y, i) => (
            <path
              key={y}
              d={i % 2 ? `M49 ${y}q-26-2-28-18q24-2 28 18` : `M49 ${y}q26-2 28-18q-24-2-28 18`}
              fill={LEAF}
            />
          ))}
        </>
      )}
      {look === 'flower' &&
        (share >= 1 ? (
          <g transform={`translate(50 ${top})`}>
            {[0, 60, 120, 180, 240, 300].map(angle => (
              <ellipse
                key={angle}
                rx="10"
                ry="15"
                cy="-15"
                fill={tint}
                transform={`rotate(${angle})`}
              />
            ))}
            <circle r="10" fill="#ffd02e" />
          </g>
        ) : (
          <ellipse cx="50" cy={top - 4} rx={6 + share * 6} ry={9 + share * 7} fill={tint} />
        ))}
      {look === 'stalk' && (
        <>
          {Array.from({ length: Math.round(share * 3) }, (_, i) => (
            <g
              key={i}
              transform={`translate(${i % 2 ? 32 : 68} ${80 - i * 19}) rotate(${i % 2 ? 24 : -24})`}
            >
              <rect x="-17" y="-8" width="34" height="16" rx="8" fill={STEM} />
              {[-9, 0, 9].map(x => (
                <circle key={x} cx={x} r="4.5" fill={tint} />
              ))}
            </g>
          ))}
          <circle cx="50" cy={top} r="7" fill={LEAF} />
        </>
      )}
      {look === 'tulip' && (
        <g transform={amount > target ? 'rotate(38 50 100)' : undefined}>
          <path d="M50 102V46" stroke={STEM} strokeWidth="6" strokeLinecap="round" />
          <path d="M50 98q-28-4-26-38q22 8 26 38M50 98q28-4 26-38q-22 8-26 38" fill={LEAF} />
          <path
            d="M30 20q10 4 11 12q3-14 9-20q6 6 9 20q1-8 11-12q6 34-20 36q-26-2-20-36"
            fill={amount > target ? '#a08a7d' : tint}
            transform={`translate(50 56) scale(${amount > target ? 0.7 : 1 - share * 0.35}) translate(-50 -56)`}
          />
        </g>
      )}
    </svg>
  );
}
