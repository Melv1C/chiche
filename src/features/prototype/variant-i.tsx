import { Award, House, Plus, UserRound, UsersRound } from 'lucide-react';
import { useState, type PointerEvent } from 'react';

import { Mascot } from '@/features/mascot/components/mascot';

import { Sheet } from './bits';
import { Badges, Create, Detail, Friends, Me, hueOf, moodOf } from './pages';
import { DAYS, TODAY, amountOf, isKept, unitOf, type Game, type Goal } from './store';
import { Shape } from './variant-d';

import './variant-i.css';

const TABS = [
  { id: 'home', label: 'Accueil', Icon: House },
  { id: 'friends', label: 'Amis', Icon: UsersRound },
  { id: 'create', label: 'Ajouter', Icon: Plus },
  { id: 'badges', label: 'Badges', Icon: Award },
  { id: 'me', label: 'Profil', Icon: UserRound },
];

/** A mixing desk: one tube per goal, all side by side. Pull a level up or down, on any of the 7 days. */
export function VariantI({ game }: { game: Game }) {
  const [tab, setTab] = useState('home');
  const [day, setDay] = useState(TODAY);
  const [touched, setTouched] = useState(game.goals[0].id);
  const [opened, setOpened] = useState<string | null>(null);
  const detailed = game.goals.find(({ id }) => id === opened);

  return (
    <div className="vi">
      {tab === 'home' ? (
        <>
          <ul className="vi-week" aria-label="Jour affiché">
            {DAYS.map((item, index) => (
              <li key={item.name}>
                <button
                  type="button"
                  aria-label={item.name}
                  aria-pressed={index === day}
                  onClick={() => setDay(index)}
                >
                  {item.short}
                  <b>{item.number}</b>
                </button>
              </li>
            ))}
          </ul>
          <h1>{day === TODAY ? 'Aujourd’hui' : DAYS[day].name}</h1>
          <div className="vi-desk">
            {game.goals.map((goal, index) => (
              <Tube
                key={goal.id}
                goal={goal}
                day={day}
                hue={hueOf(index)}
                hasMascot={touched === goal.id}
                onChange={amount => {
                  setTouched(goal.id);
                  game.setDay(goal.id, day, amount);
                }}
                onOpen={() => setOpened(goal.id)}
              />
            ))}
          </div>
        </>
      ) : (
        <div className="vi-page">
          <h1>{TABS.find(({ id }) => id === tab)?.label}</h1>
          {tab === 'friends' && <Friends game={game} />}
          {tab === 'badges' && <Badges />}
          {tab === 'me' && <Me />}
          {tab === 'create' && (
            <Create
              onCreate={draft => {
                setTouched(game.create(draft));
                setTab('home');
              }}
            />
          )}
        </div>
      )}
      <nav aria-label="Navigation principale">
        {TABS.map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            aria-current={tab === id ? 'page' : undefined}
            onClick={() => setTab(id)}
          >
            <Icon aria-hidden size={24} strokeWidth={2.75} />
            {label}
          </button>
        ))}
      </nav>
      {detailed && (
        <Sheet title={detailed.title} onClose={() => setOpened(null)}>
          <Detail goal={detailed} game={game} />
        </Sheet>
      )}
    </div>
  );
}

function Tube({
  goal,
  day,
  hue,
  hasMascot,
  onChange,
  onOpen,
}: {
  goal: Goal;
  day: number;
  hue: number;
  hasMascot: boolean;
  onChange: (amount: number) => void;
  onOpen: () => void;
}) {
  const amount = amountOf(goal, day);
  const others = amount - goal.days[day];
  const isLimit = goal.kind === 'less';
  const max = isLimit ? goal.target + 2 : goal.target;
  const isOver = isLimit && amount > goal.target;
  const isDone = !isLimit && isKept(goal, day);

  const setTotal = (total: number) => onChange(Math.max(total - others, 0));

  const drag = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const share = (box.bottom - event.clientY - 30) / (box.height - 60);

    setTotal(Math.round(Math.min(Math.max(share, 0), 1) * max));
  };

  return (
    <section className="vi-strip" data-hue={hue} aria-label={goal.title}>
      <button type="button" className="vi-name" onClick={onOpen}>
        {goal.title}
      </button>
      <div
        className="vi-tube"
        data-over={isOver}
        role="slider"
        tabIndex={0}
        aria-orientation="vertical"
        aria-label={goal.title}
        aria-valuemin={others}
        aria-valuemax={max}
        aria-valuenow={amount}
        aria-valuetext={`${amount} sur ${goal.target} ${goal.many}`}
        onPointerDown={event => {
          event.currentTarget.setPointerCapture(event.pointerId);
          drag(event);
        }}
        onPointerMove={event => {
          if (event.buttons > 0) {
            drag(event);
          }
        }}
        onKeyDown={event => {
          const step = { ArrowUp: 1, ArrowDown: -1 }[event.key];

          if (step) {
            event.preventDefault();
            setTotal(amount + step);
          }
        }}
      >
        {isLimit && <em style={{ bottom: `${(goal.target / max) * 78 + 12}%` }}>max</em>}
        <div className="vi-level" style={{ height: `${Math.min(amount / max, 1) * 78 + 12}%` }}>
          {hasMascot && (
            <span className="vi-mascot">
              <Mascot mood={moodOf(goal)} />
            </span>
          )}
          {isDone && !hasMascot && <Shape count={6} filled={6} />}
        </div>
        <b>
          {amount}
          <small>/{goal.target}</small>
        </b>
      </div>
      <button
        type="button"
        className="vi-plus"
        aria-label={`Ajouter 1 ${goal.one}, ${goal.title}`}
        onClick={() => onChange(goal.days[day] + 1)}
      >
        +1
      </button>
      <small>{unitOf(goal, 1)}</small>
    </section>
  );
}
