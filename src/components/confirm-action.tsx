import { useState, useTransition, type ReactNode } from 'react';

import { Button } from '@/components/ui/button';

import { Failure } from './failure';

const focus = (element: HTMLElement | null) => {
  element?.focus();
};

/** A button that asks `question` before it runs `action`. */
export function ConfirmAction({
  trigger,
  question,
  cancel,
  confirm,
  action,
}: {
  trigger: ReactNode;
  question: string;
  cancel: string;
  confirm: string;
  action: () => Promise<void>;
}) {
  const [isPending, startTransition] = useTransition();
  const [isConfirming, setIsConfirming] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);

  const run = () => {
    setHasFailed(false);

    startTransition(async () => {
      try {
        await action();

        setIsConfirming(false);
      } catch {
        setHasFailed(true);
      }
    });
  };

  if (!isConfirming) {
    return (
      <Button
        variant="link-muted"
        onClick={() => {
          setIsConfirming(true);
        }}
      >
        {trigger}
      </Button>
    );
  }

  return (
    <fieldset className="grid w-full gap-3">
      <legend className="mb-3">{question}</legend>
      {hasFailed && <Failure />}
      <div className="flex flex-wrap justify-end gap-2">
        <Button
          variant="outline"
          ref={focus}
          onClick={() => {
            setIsConfirming(false);
          }}
        >
          {cancel}
        </Button>
        <Button variant="destructive" disabled={isPending} onClick={run}>
          {confirm}
        </Button>
      </div>
    </fieldset>
  );
}
