import { useRouter } from '@tanstack/react-router';
import { useRef, useState, useTransition } from 'react';

import { useAnnounceBadges } from '@/features/badges/lib/use-announce-badges';
import { addToday, undoAdd } from '@/features/goals/actions/goals';
import { limitMood, type Mood } from '@/features/mascot/lib/mood';

import type { Direction } from './limit';

interface LoggedGoal {
  id: string;
  title: string;
  amount: number;
  share: number | null;
  target: number;
  direction: Direction;
}

const useSavedAmounts = () => {
  const router = useRouter();
  const [changes, setChanges] = useState<Record<string, number | undefined>>({});
  const [failedId, setFailedId] = useState<string>();
  const [isPending, startTransition] = useTransition();
  const burst = useRef({ pending: 0, hasFailed: false });

  const progressOf = ({ id, amount, share }: LoggedGoal) => {
    const change = changes[id] ?? 0;

    return { amount: amount + change, share: share === null ? null : share + change };
  };

  const change = (id: string, count: number) => {
    setChanges(current => ({ ...current, [id]: (current[id] ?? 0) + count }));
  };

  const refresh = async () => {
    if (burst.current.pending > 0 || burst.current.hasFailed) {
      return;
    }

    await router.invalidate();

    if (burst.current.pending === 0) {
      setChanges({});
    }
  };

  const save = (
    id: string,
    count: number,
    { request, onFail }: { request: () => Promise<void>; onFail: () => void },
  ) => {
    if (burst.current.pending === 0) {
      burst.current.hasFailed = false;
    }

    burst.current.pending += 1;

    setFailedId(undefined);

    change(id, count);

    startTransition(async () => {
      try {
        await request();
      } catch {
        burst.current.hasFailed = true;

        change(id, -count);

        setFailedId(id);

        onFail();
      }

      burst.current.pending -= 1;

      await refresh();
    });
  };

  return { progressOf, save, isPending, failedId };
};

/** Logs progress on `goals`, and takes it back. The amounts change at once, then the page loads again once every change is saved. `onReact` gets the mood of the mascot after each tap. */
export function useGoalLog(goals: LoggedGoal[], onReact?: (mood: Mood) => void) {
  const announceBadges = useAnnounceBadges();
  const { progressOf, save, isPending, failedId } = useSavedAmounts();
  const [adds, setAdds] = useState<{ goalId: string; day: string; amount: number }[]>([]);

  const lastAdd = adds.at(-1);
  const lastGoal = goals.find(({ id }) => id === lastAdd?.goalId);

  const add = (goal: LoggedGoal, added: 'one' | 'missing') => {
    const { amount } = progressOf(goal);
    const count = added === 'one' ? 1 : goal.target - amount;
    const next = amount + count;

    onReact?.(limitMood(goal, next) ?? (next >= goal.target ? 'proud' : 'surprised'));

    save(goal.id, count, {
      request: async () => {
        const { badges, ...undoable } = await addToday({ data: { goalId: goal.id, added } });

        setAdds(current => [...current, { goalId: goal.id, ...undoable }]);

        announceBadges(badges);
      },
      onFail: () => {
        onReact?.(limitMood(goal, amount) ?? 'sulking');
      },
    });
  };

  const undo = () => {
    if (!lastAdd || !lastGoal) {
      return;
    }

    const { amount } = progressOf(lastGoal);

    onReact?.(limitMood(lastGoal, amount - lastAdd.amount) ?? 'sulking');

    save(lastGoal.id, -lastAdd.amount, {
      request: async () => {
        await undoAdd({ data: lastAdd });

        setAdds(current => current.filter(item => item !== lastAdd));
      },
      onFail: () => {
        onReact?.(limitMood(lastGoal, amount) ?? 'sulking');
      },
    });
  };

  return { progressOf, add, undo, undoneTitle: lastGoal?.title, isPending, failedId };
}

export type GoalLog = ReturnType<typeof useGoalLog>;
