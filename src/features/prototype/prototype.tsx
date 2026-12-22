import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useState } from 'react';

import './prototype.css';
import { useGame } from './store';
import { VariantA } from './variant-a';
import { VariantB } from './variant-b';
import { VariantC } from './variant-c';
import { VariantD } from './variant-d';
import { VariantE } from './variant-e';
import { VariantF } from './variant-f';
import { VariantG } from './variant-g';
import { VariantH } from './variant-h';
import { VariantI } from './variant-i';
import { VariantJ } from './variant-j';
import { VariantK } from './variant-k';
import { VariantL } from './variant-l';
import { VariantM } from './variant-m';
import { VariantN } from './variant-n';
import { VariantO } from './variant-o';

const VARIANTS = [
  { key: 'K', name: 'Mosaïque', Screen: VariantK },
  { key: 'L', name: 'Liste', Screen: VariantL },
  { key: 'M', name: 'Rouleau', Screen: VariantM },
  { key: 'N', name: 'Bulles', Screen: VariantN },
  { key: 'O', name: 'La bande', Screen: VariantO },
  { key: 'F', name: 'Bandes', Screen: VariantF },
  { key: 'G', name: 'Fleur', Screen: VariantG },
  { key: 'I', name: 'Tubes', Screen: VariantI },
  { key: 'A', name: 'Cartes', Screen: VariantA },
  { key: 'D', name: 'Formes', Screen: VariantD },
];

/** Dropped after the first two rounds, still open by their key in the URL. */
const DROPPED = [
  { key: 'B', name: 'Potager', Screen: VariantB },
  { key: 'C', name: 'Discussion', Screen: VariantC },
  { key: 'E', name: 'Plateau', Screen: VariantE },
  { key: 'H', name: 'Bocal', Screen: VariantH },
  { key: 'J', name: 'Totems', Screen: VariantJ },
];

const COUNTS = [1, 5, 12, 20];

export function Prototype({
  variant,
  onChange,
}: {
  variant?: string;
  onChange: (variant: string) => void;
}) {
  const game = useGame();
  const [round, setRound] = useState(0);
  const index = Math.max(
    VARIANTS.findIndex(({ key }) => key === variant),
    0,
  );
  const { key, name, Screen } = DROPPED.find(item => item.key === variant) ?? VARIANTS[index];

  const go = (step: number) => {
    onChange(VARIANTS[(index + step + VARIANTS.length) % VARIANTS.length].key);
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.target as HTMLElement).closest?.('input, textarea, [contenteditable]')) {
        return;
      }

      if (event.key === 'ArrowLeft') {
        go(-1);
      } else if (event.key === 'ArrowRight') {
        go(1);
      }
    };

    window.addEventListener('keydown', onKey);

    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <div className="proto">
      <div className="proto-phone">
        <Screen key={`${key}-${round}`} game={game} />
      </div>
      <div className="proto-bar">
        <button type="button" aria-label="Version précédente" onClick={() => go(-1)}>
          <ChevronLeft aria-hidden />
        </button>
        <span aria-live="polite">
          {key} : {name}
        </span>
        <button type="button" aria-label="Version suivante" onClick={() => go(1)}>
          <ChevronRight aria-hidden />
        </button>
        <div role="group" aria-label="Nombre d’objectifs">
          {COUNTS.map(count => (
            <button
              key={count}
              type="button"
              aria-label={`${count} objectifs`}
              aria-pressed={game.goals.length === count}
              onClick={() => {
                game.show(count);
                setRound(round + 1);
              }}
            >
              {count}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
