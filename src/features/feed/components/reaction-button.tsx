import { startTransition, useActionState, useOptimistic, useState } from 'react';

import { Failure } from '@/components/failure';
import { Button } from '@/components/ui/button';
import { setReaction, type fetchFeed } from '@/features/feed/actions/feed';

type Reaction = Awaited<ReturnType<typeof fetchFeed>>['events'][number]['reactions'][number];

/** Adds the user's reaction to an event, or removes it. Quick taps are saved one after the other. */
export function ReactionButton({ eventId, reaction }: { eventId: number; reaction: Reaction }) {
  const { emoji, count, isMine } = reaction;
  const [hasFailed, setHasFailed] = useState(false);

  const [isSaved, save] = useActionState(async (current: boolean, isOn: boolean) => {
    try {
      await setReaction({ data: { eventId, emoji, isOn } });

      return isOn;
    } catch {
      setHasFailed(true);

      return current;
    }
  }, isMine);

  const [isOn, setIsOn] = useOptimistic(isSaved);

  const total = count - Number(isMine) + Number(isOn);

  const toggle = () => {
    setHasFailed(false);

    startTransition(() => {
      setIsOn(!isOn);

      save(!isOn);
    });
  };

  return (
    <>
      <Button variant={isOn ? 'default' : 'outline'} aria-pressed={isOn} onClick={toggle}>
        {emoji} {total > 0 && total}
      </Button>
      {hasFailed && (
        <div className="order-last w-full">
          <Failure />
        </div>
      )}
    </>
  );
}
