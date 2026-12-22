import { useRouter } from '@tanstack/react-router';
import { useRef, useState } from 'react';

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

const useChanges = () => {
  const [changes, setChanges] = useState<Record<string, number | undefined>>({});

  const progressOf = ({ id, amount, share }: LoggedGoal) => {
    const change = changes[id] ?? 0;

    return { amount: amount + change, share: share === null ? null : share + change };
  };

  const change = (id: string, count: number) => {
    setChanges(current => ({ ...current, [id]: (current[id] ?? 0) + count }));
  };

  return { progressOf, change };
};

const useSavedAmounts = () => {
  const router = useRouter();
  const { progressOf, change } = useChanges();
  const [failedId, setFailedId] = useState<string>();
  const [isPending, setIsPending] = useState(false);
  const burst = useRef({ pending: 0, hasFailed: false });
  const saved = useRef<[id: string, count: number][]>([]);

  const reload = async () => {
    const reloaded = saved.current;

    saved.current = [];

    await router.invalidate();

    for (const [id, count] of reloaded) {
      change(id, -count);
    }
  };

  const save = async (
    id: string,
    count: number,
    { request, onFail }: { request: () => Promise<void>; onFail: () => void },
  ) => {
    if (burst.current.pending === 0) {
      burst.current.hasFailed = false;
    }

    burst.current.pending += 1;

    setIsPending(true);

    setFailedId(undefined);

    change(id, count);

    try {
      await request();

      saved.current.push([id, count]);
    } catch {
      burst.current.hasFailed = true;

      change(id, -count);

      setFailedId(id);

      onFail();
    }

    burst.current.pending -= 1;

    if (burst.current.pending === 0 && !burst.current.hasFailed) {
      await reload();
    }

    setIsPending(burst.current.pending > 0);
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

    void save(goal.id, count, {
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

    void save(lastGoal.id, -lastAdd.amount, {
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
