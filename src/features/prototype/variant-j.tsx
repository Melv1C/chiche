import { Award, Plus, Settings2, Undo2 } from 'lucide-react';
import { useRef, useState, type ReactNode } from 'react';

import { Mascot } from '@/features/mascot/components/mascot';

import { Reactions, Sheet } from './bits';
import { Badges, Create, Detail, Me, hueOf, levelOf } from './pages';
import { BADGES, FRIENDS, actionOf, amountOf, isKept, type Game } from './store';

import './variant-j.css';

const NAMES = ['Moi', ...FRIENDS.map(({ name }) => name)];

/** Everyone is a totem, built from their promises. Yours and your friends' stand side by side. */
export function VariantJ({ game }: { game: Game }) {
  const rowRef = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(0);
  const [sheet, setSheet] = useState<string | null>(null);
  const [hat, setHat] = useState('7');
  const goal = game.goals.find(({ id }) => id === sheet);
  const close = () => setSheet(null);

  return (
    <div className="vj">
      <nav aria-label="Totems">
        {NAMES.map((name, index) => (
          <button
            key={name}
            type="button"
            aria-current={index === current ? 'page' : undefined}
            onClick={() => {
              const row = rowRef.current;

              row?.children[index].scrollIntoView({
                behavior: 'smooth',
                inline: 'center',
                block: 'nearest',
              });
            }}
          >
            {name}
          </button>
        ))}
      </nav>

      <div
        ref={rowRef}
        className="vj-row"
        onScroll={({ currentTarget }) => {
          const { scrollLeft, scrollWidth, clientWidth } = currentTarget;

          setCurrent(Math.round((scrollLeft / (scrollWidth - clientWidth)) * (NAMES.length - 1)));
        }}
      >
        <article aria-label="Mon totem">
          <p className="vj-says" aria-live="polite">
            {game.line}
          </p>
          <div className="vj-totem">
            <div className="vj-head">
              <button
                type="button"
                aria-label="Changer de badge"
                onClick={() => setSheet('badges')}
              >
                {hat}
              </button>
              <Mascot mood={game.mood} />
            </div>
            {game.goals.map((item, index) => (
              <Block
                key={item.id}
                index={index}
                level={levelOf(item)}
                isDone={item.kind !== 'less' && isKept(item)}
                title={item.title}
                count={`${amountOf(item)}/${item.target}`}
                onOpen={() => setSheet(item.id)}
              >
                {!(item.kind === 'challenge' && isKept(item)) && (
                  <button
                    type="button"
                    className="vj-log"
                    aria-label={`${actionOf(item)} : ${item.title}`}
                    onClick={() => game.log(item)}
                  >
                    {item.kind === 'challenge' ? 'Fait' : actionOf(item)}
                  </button>
                )}
              </Block>
            ))}
          </div>
        </article>

        {FRIENDS.map(({ name, goals }, friend) => {
          const event = game.events.find(item => item.name === name);

          return (
            <article key={name} aria-label={`Totem de ${name}`}>
              {event && (
                <div className="vj-says">
                  {name} {event.text}
                  <Reactions event={event} game={game} />
                </div>
              )}
              <div className="vj-totem">
                <Face index={friend} />
                {goals.map(({ title, amount, target }, index) => {
                  const isLimit = title.startsWith('Moins');

                  return (
                    <Block
                      key={title}
                      index={index + friend + 1}
                      level={
                        isLimit ? Math.max(1 - amount / target, 0) : Math.min(amount / target, 1)
                      }
                      isDone={!isLimit && amount >= target}
                      title={title}
                      count={`${amount}/${target}`}
                    />
                  );
                })}
              </div>
            </article>
          );
        })}
      </div>

      <footer>
        <button type="button" onClick={() => setSheet('me')}>
          <Settings2 aria-hidden size={20} /> Réglages
        </button>
        {game.lastLog && current === 0 ? (
          <button type="button" className="vj-add" onClick={game.undo}>
            <Undo2 aria-hidden size={20} strokeWidth={3} /> Annuler
          </button>
        ) : (
          <button type="button" className="vj-add" onClick={() => setSheet('create')}>
            <Plus aria-hidden size={20} strokeWidth={3} /> Un bloc
          </button>
        )}
        <button type="button" onClick={() => setSheet('badges')}>
          <Award aria-hidden size={20} /> Badges
        </button>
      </footer>

      {goal && (
        <Sheet title={goal.title} onClose={close}>
          <Detail goal={goal} game={game} />
        </Sheet>
      )}
      {sheet === 'me' && (
        <Sheet title="Réglages" onClose={close}>
          <Me />
        </Sheet>
      )}
      {sheet === 'create' && (
        <Sheet title="Un bloc de plus" onClose={close}>
          <Create
            onCreate={draft => {
              game.create(draft);
              close();
            }}
          />
        </Sheet>
      )}
      {sheet === 'badges' && (
        <Sheet title="Badges" onClose={close}>
          <p>Choisis le badge que ton totem porte. Tes amis le voient.</p>
          <div className="vj-hats">
            {BADGES.filter(({ isWon }) => isWon).map(({ name, mark }) => (
              <button
                key={mark}
                type="button"
                aria-pressed={hat === mark}
                onClick={() => setHat(mark)}
              >
                <b>{mark}</b>
                {name}
              </button>
            ))}
          </div>
          <Badges />
        </Sheet>
      )}
    </div>
  );
}

function Block({
  index,
  level,
  isDone,
  title,
  count,
  onOpen,
  children,
}: {
  index: number;
  level: number;
  isDone: boolean;
  title: string;
  count: string;
  onOpen?: () => void;
  children?: ReactNode;
}) {
  const text = (
    <>
      <b>{title}</b>
      <span>{count}</span>
    </>
  );

  return (
    <div className="vj-block" data-hue={hueOf(index)} data-cut={index % 5} data-done={isDone}>
      <i aria-hidden style={{ height: `${level * 100}%` }} />
      {onOpen ? (
        <button type="button" className="vj-title" onClick={onOpen}>
          {text}
        </button>
      ) : (
        <p className="vj-title">{text}</p>
      )}
      {children}
    </div>
  );
}

const SKINS = ['#ff7a55', '#1fcb87', '#ff8fca'];

function Face({ index }: { index: number }) {
  return (
    <svg className="vj-face" viewBox="0 0 120 92" aria-hidden>
      {index === 0 && <path d="M10 92V44a50 44 0 0 1 100 0V92Z" fill={SKINS[0]} />}
      {index === 1 && <path d="M8 92 22 12l24 16h28l24-16 14 80Z" fill={SKINS[1]} />}
      {index === 2 && <path d="M60 4 112 34V92H8V34Z" fill={SKINS[2]} />}
      <circle cx="42" cy="52" r="13" fill="#fff" />
      <circle cx="78" cy="52" r="13" fill="#fff" />
      <circle cx={index === 1 ? 38 : 46} cy="54" r="6" fill="#141033" />
      <circle cx={index === 1 ? 74 : 82} cy="54" r="6" fill="#141033" />
      <path
        d={index === 1 ? 'M46 80q14-10 28 0' : 'M46 74q14 12 28 0'}
        stroke="#141033"
        strokeWidth="5"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
}
