import { useId } from 'react';

import type { Mood } from '@/features/mascot/lib/mood';

const BODY =
  'M98 28C88 15 101 3 120 8 113 17 117 24 127 30 166 39 184 72 180 110 176 152 142 177 101 177 59 177 24 152 21 110 18 70 48 32 98 28Z';

const MOODS: Record<Mood, { label: string; arms?: string; face: React.ReactNode }> = {
  mocking: {
    label: 'moqueur',
    face: (
      <>
        <Eye x={72} lid={23} />
        <Eye x={128} lid={17} />
        <path d="M110 66q18-12 36 0M54 78l32 2M78 133q30 14 50-9q3-4 0-8" />
        <path d="M26 124Q2 136 12 152T40 150M174 124Q198 136 188 152T160 150" strokeWidth="7" />
      </>
    ),
  },
  surprised: {
    label: 'surpris',
    arms: 'M24 118Q4 104 4 82M176 118Q196 104 196 82',
    face: (
      <>
        <Eye x={72} />
        <Eye x={128} />
        <path d="M56 62q14-10 28-3M116 59q14-7 28 3" />
        <ellipse cx="100" cy="138" rx="10" ry="13" className="fill-foreground" />
      </>
    ),
  },
  proud: {
    label: 'fier',
    arms: 'M28 92Q6 70 14 44M172 92Q194 70 186 44',
    face: (
      <>
        <path d="M54 98q18-24 36 0M110 98q18-24 36 0" />
        <path d="M70 122h60q-4 32-30 32t-30-32Z" className="fill-foreground" />
        <path d="M86 147q14-12 28 0-14 10-28 0Z" className="fill-tongue stroke-none" />
      </>
    ),
  },
  warning: {
    label: 'méfiant',
    arms: 'M24 118Q4 104 4 82M174 124Q190 140 186 164',
    face: (
      <>
        <Eye x={72} lid={17} />
        <Eye x={128} />
        <path d="M54 76l32 4M114 62q15-10 30-1M82 138h36" />
      </>
    ),
  },
  sulking: {
    label: 'boudeur',
    arms: 'M26 124Q10 140 14 164M174 124Q190 140 186 164',
    face: (
      <>
        <Eye x={72} lid={16} />
        <Eye x={128} lid={16} />
        <path d="M54 70l34 12M146 70l-34 12M82 142q18-18 36 0" />
      </>
    ),
  },
};

/** The chickpea, in one of its five moods. */
export function Mascot({ mood }: { mood: Mood }) {
  const clipId = useId();
  const { label, arms, face } = MOODS[mood];

  return (
    <svg viewBox="0 0 200 210" role="img" aria-label={`Pois chiche, humeur : ${label}`}>
      <g
        fill="none"
        strokeWidth="7"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="stroke-foreground"
      >
        <path d="M78 172v30h-13M122 172v30h13" />
        <path d={arms} />
      </g>
      <clipPath id={clipId}>
        <path d={BODY} />
      </clipPath>
      <path d={BODY} className="fill-pea" />
      <path
        clipPath={`url(#${clipId})`}
        d="M10 100Q22 164 104 162T190 80V190H10Z"
        className="fill-pea-shade"
      />
      <path
        d="M114 24q-12 14-7 32"
        fill="none"
        strokeWidth="5"
        strokeLinecap="round"
        className="stroke-pea-shade"
      />
      <g
        fill="none"
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="stroke-foreground"
      >
        {face}
      </g>
    </svg>
  );
}

function Eye({ x, lid }: { x: number; lid?: number }) {
  const clipId = useId();

  return (
    <>
      <ellipse cx={x} cy="94" rx="19" ry="21" className="fill-background" />
      {lid === undefined ? (
        <circle cx={x} cy="94" r="6" className="fill-foreground" />
      ) : (
        <>
          <circle cx={x + 5} cy="100" r="8.5" className="fill-foreground" />
          <clipPath id={clipId}>
            <ellipse cx={x} cy="94" rx="20" ry="22" />
          </clipPath>
          <g clipPath={`url(#${clipId})`}>
            <rect x={x - 22} y="70" width="44" height={lid} className="fill-pea-shade" />
          </g>
          <path d={`M${x - 19} ${70 + lid}h38`} strokeWidth="5" />
        </>
      )}
    </>
  );
}
