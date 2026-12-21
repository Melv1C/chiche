import { createFileRoute } from '@tanstack/react-router';

import { version } from '~/package.json';

export const Route = createFileRoute('/api/version')({
  server: {
    handlers: {
      GET: () => Response.json({ version }),
    },
  },
});
