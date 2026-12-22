import { ChevronDown, Plus, Settings2, Sticker, Undo2 } from 'lucide-react';
import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react';

import { Mascot } from '@/features/mascot/components/mascot';

import { Corrections, Reactions, Settings, Sheet, Stepper } from './bits';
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

import './variant-c.css';

const FACES: Record<string, string> = { Inès: '#ff7a59', Tom: '#22b8a6', Lou: '#ff5fa8' };

/** A messenger: the mascot asks, you answer. Each group and each friend is a conversation. */
export function VariantC({ game }: { game: Game }) {
  const [thread, setThread] = useState('chiche');
  const [sheet, setSheet] = useState<string | null>(null);
  const [said, setSaid] = useState<{ id?: string; me: string; reply: string }[]>([]);
  const groups = game.goals.filter(({ group }) => group.length > 0);
  const opened = game.goals.find(({ id }) => id === sheet);
  const close = () => setSheet(null);

  const answer = (goal: Goal) => {
    game.log(goal);
    setSaid(items => [
      ...items.filter(({ id }) => id !== goal.id),
      { id: goal.id, me: actionOf(goal), reply: '' },
    ]);
  };

  const rows = said.map((item, index) => ({
    ...item,
    reply: item.reply || (index === said.length - 1 ? game.line : 'Noté.'),
  }));

  return (
    <div className="vc">
      <nav aria-label="Conversations">
        <Face label="Chiche" isOn={thread === 'chiche'} onPick={() => setThread('chiche')}>
          <span className="vc-face vc-face-pea">
            <Mascot mood={game.mood} />
          </span>
        </Face>
        {groups.map(goal => (
          <Face
            key={goal.id}
            label={goal.title}
            isOn={thread === goal.id}
            onPick={() => setThread(goal.id)}
          >
            <span className="vc-face vc-face-group">{goal.group.length + 1}</span>
          </Face>
        ))}
        {FRIENDS.map(({ name }) => (
          <Face key={name} label={name} isOn={thread === name} onPick={() => setThread(name)}>
            <span className="vc-face" style={{ background: FACES[name] }}>
              {name[0]}
            </span>
          </Face>
        ))}
        <Face label="Inviter" isOn={false} onPick={() => setSheet('invite')}>
          <span className="vc-face vc-face-add">
            <Plus aria-hidden strokeWidth={3} />
          </span>
        </Face>
      </nav>

      {thread === 'chiche' && (
        <Chat
          count={said.filter(({ id }) => id === undefined).length}
          pinned={<Pinned game={game} onOpen={setSheet} />}
          composer={
            <>
              <button type="button" className="vc-tool" onClick={() => setSheet('create')}>
                <Plus aria-hidden size={20} strokeWidth={3} /> Promesse
              </button>
              <button type="button" className="vc-tool" onClick={() => setSheet('badges')}>
                <Sticker aria-hidden size={20} /> Badges
              </button>
              <button type="button" className="vc-tool" onClick={() => setSheet('settings')}>
                <Settings2 aria-hidden size={20} /> Réglages
              </button>
            </>
          }
        >
          <Bubble>Salut Camille. On est mardi, et j’ai des questions.</Bubble>
          {game.goals.map(goal => (
            <Fragment key={goal.id}>
              <Ask goal={goal} onAnswer={() => answer(goal)} onOpen={() => setSheet(goal.id)} />
              {rows
                .filter(({ id }) => id === goal.id)
                .map(row => (
                  <div key={amountOf(goal)} className="vc-pair">
                    <Bubble isMine>{row.me}</Bubble>
                    <Bubble>{row.reply}</Bubble>
                    {game.lastLog?.id === goal.id && (
                      <button
                        type="button"
                        className="vc-undo"
                        onClick={() => {
                          game.undo();
                          setSaid(items => items.filter(({ id }) => id !== goal.id));
                        }}
                      >
                        <Undo2 aria-hidden size={16} /> Annuler ma réponse
                      </button>
                    )}
                  </div>
                ))}
            </Fragment>
          ))}
          {rows
            .filter(({ id }) => id === undefined)
            .map(row => (
              <div key={row.me} className="vc-pair">
                <Bubble isMine>{row.me}</Bubble>
                <Bubble>{row.reply}</Bubble>
              </div>
            ))}
        </Chat>
      )}

      {groups
        .filter(({ id }) => id === thread)
        .map(goal => (
          <Chat
            key={goal.id}
            count={amountOf(goal)}
            pinned={
              <p className="vc-pin">
                <b>{goal.title}</b> {promiseOf(goal)}, chacun pour soi
              </p>
            }
            composer={
              <button type="button" className="vc-send" onClick={() => answer(goal)}>
                {actionOf(goal)}
              </button>
            }
          >
            {goal.group.map(({ name, amount }) => (
              <Bubble key={name} from={name}>
                {amount === 0 ? 'Rien cette semaine.' : `${amount} sur ${goal.target}.`}
                <Dots amount={amount} target={goal.target} />
              </Bubble>
            ))}
            <Bubble isMine>
              {amountOf(goal)} sur {goal.target}.
              <Dots amount={amountOf(goal)} target={goal.target} />
            </Bubble>
            <Bubble>
              {isKept(goal) ? 'Camille a fini. Tom, on t’attend.' : 'Inès a déjà fini. Je dis ça.'}
            </Bubble>
          </Chat>
        ))}

      {FRIENDS.filter(({ name }) => name === thread).map(({ name, goals }) => (
        <Chat
          key={name}
          count={0}
          pinned={
            <p className="vc-pin">
              {goals.map(({ title, amount, target }) => (
                <span key={title}>
                  <b>{title}</b> {amount} sur {target}
                </span>
              ))}
            </p>
          }
          composer={
            <p className="vc-hint">Ici, on réagit en emoji. Les excuses, c’est ailleurs.</p>
          }
        >
          {game.events
            .filter(event => event.name === name)
            .toReversed()
            .map(event => (
              <div key={event.id} className="vc-pair">
                <small>{event.when}</small>
                <Bubble from={name}>
                  {name} {event.text}
                </Bubble>
                <Reactions event={event} game={game} />
              </div>
            ))}
        </Chat>
      ))}

      {opened && (
        <Sheet title={opened.title} onClose={close}>
          <p>
            {promiseOf(opened)}. {streakOf(opened)}
          </p>
          <Corrections goal={opened} game={game} />
        </Sheet>
      )}
      {sheet === 'settings' && (
        <Sheet title="Réglages" onClose={close}>
          <Settings />
        </Sheet>
      )}
      {sheet === 'invite' && (
        <Sheet title="Inviter un ami" onClose={close}>
          <p>Envoie ton lien. La conversation s’ouvre dès que ton ami accepte.</p>
          <button type="button" className="vc-send">
            Partager mon lien
          </button>
        </Sheet>
      )}
      {sheet === 'badges' && (
        <Sheet title="Tes badges" onClose={close}>
          <ul className="vc-stickers">
            {BADGES.map(({ name, mark, how, isWon }, index) => (
              <li key={name} data-won={isWon} style={{ rotate: `${((index * 5) % 9) - 4}deg` }}>
                <i aria-hidden>{mark}</i>
                <b>{name}</b>
                <small>{isWon ? 'Gagné' : how}</small>
              </li>
            ))}
          </ul>
        </Sheet>
      )}
      {sheet === 'create' && (
        <Sheet title="Nouvelle promesse" onClose={close}>
          <Interview
            onDone={draft => {
              game.create(draft);
              setSaid(items => [
                ...items,
                {
                  me: `Je promets : ${draft.title || 'Ma promesse'}`,
                  reply: 'Chiche. J’ai tout noté.',
                },
              ]);
              setThread('chiche');
              close();
            }}
          />
        </Sheet>
      )}
    </div>
  );
}

function Face({
  label,
  isOn,
  onPick,
  children,
}: {
  label: string;
  isOn: boolean;
  onPick: () => void;
  children: ReactNode;
}) {
  return (
    <button type="button" aria-current={isOn ? 'page' : undefined} onClick={onPick}>
      {children}
      {label}
    </button>
  );
}

function Chat({
  count,
  pinned,
  composer,
  children,
}: {
  count: number;
  pinned: ReactNode;
  composer: ReactNode;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (count > 0) {
      ref.current?.scrollTo({ top: ref.current.scrollHeight, behavior: 'smooth' });
    }
  }, [count]);

  return (
    <>
      {pinned}
      <div ref={ref} className="vc-chat" aria-live="polite">
        {children}
      </div>
      <div className="vc-composer">{composer}</div>
    </>
  );
}

function Bubble({
  isMine = false,
  from,
  children,
}: {
  isMine?: boolean;
  from?: string;
  children: ReactNode;
}) {
  return (
    <div
      className="vc-bubble"
      data-mine={isMine}
      style={from ? { background: FACES[from], color: '#1d1147' } : undefined}
    >
      {from && <b>{from}</b>}
      {children}
    </div>
  );
}

function Dots({ amount, target }: { amount: number; target: number }) {
  return (
    <span className="vc-dots" aria-hidden>
      {Array.from({ length: Math.min(target, 12) }, (_, index) => (
        <i key={index} data-on={index < (amount / target) * Math.min(target, 12)} />
      ))}
    </span>
  );
}

const QUESTIONS: Record<Goal['kind'], (goal: Goal) => string> = {
  more: goal =>
    isKept(goal) ? `${goal.title} : c’est bon, frime.` : `${goal.title}, on en est où ?`,
  less: goal => `${goal.title}. Tu tiens ?`,
  challenge: goal =>
    isKept(goal) ? 'Les pompes sont faites. Je note, à regret.' : `${goal.title}. C’est fait ?`,
};

function Ask({ goal, onAnswer, onOpen }: { goal: Goal; onAnswer: () => void; onOpen: () => void }) {
  return (
    <article className="vc-ask" data-done={goal.kind !== 'less' && isKept(goal)}>
      <h2>{QUESTIONS[goal.kind](goal)}</h2>
      <Dots
        amount={goal.kind === 'less' ? goal.target - amountOf(goal) : amountOf(goal)}
        target={goal.target}
      />
      <p>{statusOf(goal)}</p>
      <div>
        {!(goal.kind === 'challenge' && isKept(goal)) && (
          <button type="button" className="vc-reply" onClick={onAnswer}>
            {actionOf(goal)}
          </button>
        )}
        <button type="button" className="vc-more" onClick={onOpen}>
          Corriger
        </button>
      </div>
    </article>
  );
}

function Pinned({ game, onOpen }: { game: Game; onOpen: (id: string) => void }) {
  const left = game.goals.filter(isTodo).length;

  return (
    <details className="vc-summary">
      <summary>
        <span>{left === 0 ? 'Tout est fait aujourd’hui' : `${left} réponses en attente`}</span>
        <span>
          Mes promesses <ChevronDown aria-hidden size={18} strokeWidth={3} />
        </span>
      </summary>
      <ul>
        {game.goals.map(goal => (
          <li key={goal.id}>
            <button type="button" onClick={() => onOpen(goal.id)}>
              <b>{goal.title}</b>
              <span>{statusOf(goal)}</span>
            </button>
          </li>
        ))}
      </ul>
    </details>
  );
}

function Interview({ onDone }: { onDone: (draft: Draft) => void }) {
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);

  const next = (values: Partial<Draft>) => {
    setDraft(current => ({ ...current, ...values }));
    setStep(current => current + 1);
  };

  const every = { daily: 'Par jour', weekly: 'Par semaine', yearly: 'Par an' };
  const kinds = { more: 'En faire plus', less: 'En faire moins', challenge: 'Un défi de 30 jours' };

  return (
    <div className="vc-interview">
      <Bubble>Tu promets quoi, cette fois ?</Bubble>
      {step === 0 && (
        <form
          onSubmit={event => {
            event.preventDefault();
            next({});
          }}
        >
          <input
            className="p-text"
            aria-label="Ta promesse"
            placeholder="Faire du sport"
            value={draft.title}
            onChange={event => setDraft({ ...draft, title: event.target.value })}
          />
          <button type="submit" className="vc-reply">
            Envoyer
          </button>
          <p>
            {IDEAS.map(idea => (
              <button
                key={idea.title}
                type="button"
                className="vc-more"
                onClick={() => next({ title: idea.title, unit: idea.unit, target: idea.target })}
              >
                {idea.title}
              </button>
            ))}
          </p>
        </form>
      )}
      {step > 0 && (
        <>
          <Bubble isMine>{draft.title || 'Ma promesse'}</Bubble>
          <Bubble>Pour en faire plus, ou moins ?</Bubble>
        </>
      )}
      {step === 1 && (
        <p>
          {(['more', 'less', 'challenge'] as const).map(kind => (
            <button key={kind} type="button" className="vc-reply" onClick={() => next({ kind })}>
              {kinds[kind]}
            </button>
          ))}
        </p>
      )}
      {step > 1 && (
        <>
          <Bubble isMine>{kinds[draft.kind]}</Bubble>
          <Bubble>Combien ? Reste réaliste, je te connais.</Bubble>
        </>
      )}
      {step === 2 && (
        <div className="vc-amount">
          <Stepper
            value={draft.target}
            min={1}
            label="Quantité"
            onChange={target => setDraft({ ...draft, target })}
          />
          <input
            className="p-text"
            aria-label="Unité"
            value={draft.unit}
            onChange={event => setDraft({ ...draft, unit: event.target.value })}
          />
          {(['daily', 'weekly', 'yearly'] as const).map(rhythm => (
            <button
              key={rhythm}
              type="button"
              className="vc-reply"
              onClick={() => next({ rhythm })}
            >
              {every[rhythm]}
            </button>
          ))}
        </div>
      )}
      {step > 2 && (
        <>
          <Bubble isMine>
            {draft.target} {draft.unit}, {every[draft.rhythm].toLowerCase()}
          </Bubble>
          <Bubble>Tes amis verront tout. Chiche ?</Bubble>
          <p>
            <button type="button" className="vc-reply" onClick={() => onDone(draft)}>
              Chiche !
            </button>
            <button
              type="button"
              className="vc-more"
              onClick={() => onDone({ ...draft, isPrivate: true })}
            >
              Chiche, mais en privé
            </button>
          </p>
        </>
      )}
    </div>
  );
}
