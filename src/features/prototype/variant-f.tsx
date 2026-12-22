import { Award, History, Plus, Settings2, Undo2, UsersRound } from 'lucide-react';
import { useState } from 'react';

import { Mascot } from '@/features/mascot/components/mascot';

import { Sheet } from './bits';
import { Badges, Create, Detail, Friends, Me, hueOf, levelOf, moodOf } from './pages';
import { actionOf, amountOf, isKept, statusOf, type Game, type Goal } from './store';
import { GoalShape } from './variant-d';

import './variant-f.css';

const PAGES = [
  { id: 'friends', label: 'Amis', Icon: UsersRound },
  { id: 'create', label: 'Ajouter', Icon: Plus },
  { id: 'badges', label: 'Badges', Icon: Award },
  { id: 'me', label: 'Réglages', Icon: Settings2 },
];

/** An accordion that fills the screen: every goal stays in sight as a band, the open one takes the rest. */
export function VariantF({ game }: { game: Game }) {
  const [open, setOpen] = useState(game.goals[0].id);
  const [history, setHistory] = useState<Goal['id'] | null>(null);
  const detailed = game.goals.find(({ id }) => id === history);
  const page = PAGES.find(({ id }) => id === open);

  return (
    <div className="vf">
      <div className="vf-bands">
        {game.goals.map((goal, index) => (
          <Band
            key={goal.id}
            goal={goal}
            game={game}
            hue={hueOf(index)}
            isOpen={open === goal.id}
            onOpen={() => setOpen(goal.id)}
            onHistory={() => setHistory(goal.id)}
          />
        ))}
        {page && (
          <section className="vf-page" aria-label={page.label}>
            <h1>{page.label}</h1>
            {open === 'friends' && <Friends game={game} />}
            {open === 'badges' && <Badges />}
            {open === 'me' && <Me />}
            {open === 'create' && <Create onCreate={draft => setOpen(game.create(draft))} />}
          </section>
        )}
      </div>
      <nav aria-label="Navigation principale">
        {PAGES.map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            aria-pressed={open === id}
            onClick={() => setOpen(open === id ? game.goals[0].id : id)}
          >
            <Icon aria-hidden size={22} strokeWidth={2.75} />
            {label}
          </button>
        ))}
      </nav>
      {detailed && (
        <Sheet title={detailed.title} onClose={() => setHistory(null)}>
          <Detail goal={detailed} game={game} />
        </Sheet>
      )}
    </div>
  );
}

function Band({
  goal,
  game,
  hue,
  isOpen,
  onOpen,
  onHistory,
}: {
  goal: Goal;
  game: Game;
  hue: number;
  isOpen: boolean;
  onOpen: () => void;
  onHistory: () => void;
}) {
  const level = levelOf(goal);
  const isOver = goal.kind === 'challenge' && isKept(goal);
  const empty = `${(1 - level) * 100}%`;

  return (
    <section className="vf-band" data-hue={hue} data-open={isOpen} aria-label={goal.title}>
      <div
        className="vf-fill"
        style={{
          clipPath: isOpen ? `inset(${26 + (1 - level) * 52}% 0 0 0)` : `inset(0 ${empty} 0 0)`,
        }}
      />
      <button type="button" className="vf-head" aria-expanded={isOpen} onClick={onOpen}>
        <b>{goal.title}</b>
        {!isOpen && (
          <span>
            {amountOf(goal)}/{goal.target}
          </span>
        )}
      </button>
      {isOpen && (
        <div
          className="vf-rider"
          aria-hidden
          style={{ top: `calc(${26 + (1 - level) * 52}% - 98px)` }}
        >
          <Mascot mood={moodOf(goal)} />
        </div>
      )}
      {isOpen && (
        <div className="vf-body">
          <p aria-live="polite">{game.lastLog?.id === goal.id ? game.line : statusOf(goal)}</p>
          <div className="vf-scene">
            <span>
              <GoalShape goal={goal} />
              <b>
                {amountOf(goal)}
                <small>/{goal.target}</small>
              </b>
            </span>
          </div>
          {!isOver && (
            <button type="button" className="vf-main" onClick={() => game.log(goal)}>
              {actionOf(goal)}
            </button>
          )}
          <div className="vf-row">
            <button type="button" onClick={onHistory}>
              <History aria-hidden size={18} /> Historique
            </button>
            {game.lastLog?.id === goal.id && (
              <button type="button" onClick={game.undo}>
                <Undo2 aria-hidden size={18} /> Annuler
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
