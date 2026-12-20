import type { fetchReceivedReactions } from '@/features/feed/actions/feed';

type Received = Awaited<ReturnType<typeof fetchReceivedReactions>>;

/** Who reacted to what the user did. Nothing until a friend reacts. */
export function ReceivedReactions({ events }: { events: Received }) {
  if (events.length === 0) {
    return null;
  }

  return (
    <section aria-labelledby="received" className="grid gap-4 border-t pt-6">
      <h2 id="received" className="text-xl font-bold">
        Ils ont réagi
      </h2>
      <ul className="divide-y">
        {events.map(({ id, text, reactions }) => (
          <li key={id} className="py-3 wrap-break-word">
            <p>
              <span className="font-bold">Tu</span> {text}
            </p>
            {reactions.map(({ emoji, names }) => (
              <p key={emoji} className="text-muted-foreground">
                {emoji} {names.join(', ')}
              </p>
            ))}
          </li>
        ))}
      </ul>
    </section>
  );
}
