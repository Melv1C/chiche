import { History, LayoutGrid, Undo2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import { Mascot } from '@/features/mascot/components/mascot';

import { Links, Secondary, canLog, hueOf, levelOf, moodOf } from './pages';
import { actionOf, amountOf, isKept, isTodo, statusOf, type Game, type Goal } from './store';
import { GoalShape } from './variant-d';

import './variant-k.css';

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Cut `box` in two along its longer side, by weight, until each goal has its part. */
const divide = (items: { id: string; weight: number }[], box: Box): Record<string, Box> => {
  if (items.length <= 1) {
    return items[0] ? { [items[0].id]: box } : {};
  }

  const total = items.reduce((sum, { weight }) => sum + weight, 0);
  let cut = 1;
  let head = items[0].weight;

  while (cut < items.length - 1 && head + items[cut].weight / 2 < total / 2) {
    head += items[cut].weight;
    cut += 1;
  }

  const share = head / total;
  const isWide = box.w > box.h * 1.05;
  const first = isWide ? { ...box, w: box.w * share } : { ...box, h: box.h * share };
  const second = isWide
    ? { ...box, x: box.x + first.w, w: box.w - first.w }
    : { ...box, y: box.y + first.h, h: box.h - first.h };

  return { ...divide(items.slice(0, cut), first), ...divide(items.slice(cut), second) };
};

/** The area a tile needs to stay readable: past it, the board scrolls. */
const SMALLEST = 13_000;

/** The goals always share the whole screen. What is left to do takes more room, what is done less. */
export function VariantK({ game }: { game: Game }) {
  const boardRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [settled, setSettled] = useState(game.goals);
  const [open, setOpen] = useState<string | null>(null);
  const [sheet, setSheet] = useState<string | null>(null);
  const { goals } = game;

  useEffect(() => {
    const board = boardRef.current;

    if (!board) {
      return;
    }

    const observer = new ResizeObserver(() => {
      setSize({ w: board.clientWidth, h: board.clientHeight });
    });

    observer.observe(board);

    return () => observer.disconnect();
  }, []);

  // WARNING: the tiles wait before they move, or a second tap would land on another goal
  useEffect(() => {
    const timer = setTimeout(() => setSettled(goals), goals.length === settled.length ? 1100 : 0);

    return () => clearTimeout(timer);
  }, [goals, settled.length]);

  const height = Math.max(size.h, (goals.length * SMALLEST) / Math.max(size.w, 300));
  const spread = goals.length > 8 ? 0.2 : 0.45;
  const boxes = divide(
    settled.map(goal => ({
      id: goal.id,
      weight: isTodo(goal) ? 1 + spread : goal.kind === 'less' ? 1 : 1 - spread / 2,
    })),
    { x: 0, y: 0, w: size.w, h: height },
  );

  return (
    <div className="vk">
      <div ref={boardRef} className="vk-board" data-open={open !== null}>
        <div style={{ height }}>
          {goals.map((goal, index) => {
            const isOpen = open === goal.id || goals.length === 1;
            const box = isOpen
              ? { x: 0, y: open ? (boardRef.current?.scrollTop ?? 0) : 0, ...size }
              : boxes[goal.id];

            return (
              box &&
              size.w > 0 && (
                <Tile
                  key={goal.id}
                  goal={goal}
                  game={game}
                  hue={hueOf(index)}
                  box={box}
                  isOpen={isOpen}
                  onOpen={() => setOpen(goal.id)}
                  onClose={goals.length > 1 ? () => setOpen(null) : undefined}
                  onHistory={() => setSheet(goal.id)}
                />
              )
            );
          })}
        </div>
      </div>
      <Links onOpen={setSheet} />
      <Secondary
        sheet={sheet}
        game={game}
        onClose={() => setSheet(null)}
        onCreate={() => setOpen(null)}
      />
    </div>
  );
}

function Tile({
  goal,
  game,
  hue,
  box,
  isOpen,
  onOpen,
  onClose,
  onHistory,
}: {
  goal: Goal;
  game: Game;
  hue: number;
  box: Box;
  isOpen: boolean;
  onOpen: () => void;
  onClose?: () => void;
  onHistory: () => void;
}) {
  const wasLogged = game.lastLog?.id === goal.id;
  const isDone = goal.kind !== 'less' && isKept(goal);
  const level = levelOf(goal);
  const scale = isOpen
    ? 'full'
    : box.w > 170 && box.h > 170
      ? 'large'
      : box.w * box.h > 17_000
        ? 'medium'
        : 'small';

  return (
    <section
      className="vk-tile"
      data-hue={hue}
      data-scale={scale}
      data-done={isDone}
      data-flat={!isOpen && box.h < 136 && box.w > 150}
      aria-label={goal.title}
      style={{ left: box.x, top: box.y, width: box.w, height: box.h }}
    >
      <div className="vk-skin">
        <div className="vk-level" style={{ height: `${level * (isOpen ? 70 : 100)}%` }}>
          {isOpen && (
            <span>
              <Mascot mood={moodOf(goal)} />
            </span>
          )}
        </div>
        {wasLogged && <i key={game.turn} className="vk-ripple" />}
        <button type="button" className="vk-open" disabled={isOpen} onClick={onOpen}>
          <b>{goal.title}</b>
          <span>
            {scale === 'small' || scale === 'medium'
              ? `${amountOf(goal)}/${goal.target}`
              : statusOf(goal)}
          </span>
        </button>
        {(scale === 'large' || isOpen) && (
          <div className="vk-shape">
            <GoalShape goal={goal} />
            {isOpen && (
              <b>
                {amountOf(goal)}
                <small>/{goal.target}</small>
              </b>
            )}
          </div>
        )}
        <div className="vk-actions">
          {canLog(goal) && (
            <button
              type="button"
              className="vk-log"
              aria-label={`${actionOf(goal)} : ${goal.title}`}
              onClick={() => game.log(goal)}
            >
              {isOpen
                ? actionOf(goal)
                : goal.kind === 'challenge'
                  ? 'Fait'
                  : scale === 'small' || box.w < (box.h < 136 ? 260 : 175)
                    ? '+1'
                    : `+1 ${goal.one}`}
            </button>
          )}
          {wasLogged && (
            <button type="button" className="vk-undo" aria-label="Annuler" onClick={game.undo}>
              <Undo2 aria-hidden size={20} strokeWidth={2.75} />
              {isOpen && 'Annuler'}
            </button>
          )}
        </div>
        {isOpen && (
          <div className="vk-row">
            {onClose && (
              <button type="button" onClick={onClose}>
                <LayoutGrid aria-hidden size={18} /> Tout voir
              </button>
            )}
            <button type="button" onClick={onHistory}>
              <History aria-hidden size={18} /> Historique
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
