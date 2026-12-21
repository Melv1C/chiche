import { describe, expect, it } from 'vite-plus/test';

import { groupLabel, progressLabel, streakLabel, targetLabel } from './target-label';

describe('the labels of a monthly goal', () => {
  it('name the month', () => {
    const goal = { target: 2, unit: 'livres', rhythm: 'monthly' as const, season: 2027 };

    expect(targetLabel(goal)).toBe('2 livres par mois');
    expect(progressLabel(goal, 1)).toBe('1 sur 2 livres ce mois-ci');
    expect(groupLabel(goal, { done: 3, total: 4 })).toBe('3 sur 4 l’ont fait ce mois-ci');

    expect([1, 3].map(streak => streakLabel('monthly', streak))).toStrictEqual([
      '1 mois de suite',
      '3 mois de suite',
    ]);
  });
});
