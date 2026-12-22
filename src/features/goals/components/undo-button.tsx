import { Undo2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import type { GoalLog } from '@/features/goals/lib/use-goal-log';

/** Takes back the last tap, whatever its goal. Nothing before a first one is saved. */
export function UndoButton({ log }: { log: GoalLog }) {
  return (
    log.undoneTitle !== undefined && (
      <Button
        size="lg"
        className="pointer-events-auto"
        aria-label={`Annuler : ${log.undoneTitle}`}
        disabled={log.isPending}
        onClick={() => {
          log.undo();
        }}
      >
        <Undo2 aria-hidden />
        Annuler
      </Button>
    )
  );
}
