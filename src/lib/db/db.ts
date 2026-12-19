import '@tanstack/react-start/server-only';
import { env } from '@/lib/env/env';

import { createDatabase } from './client';

export const db = createDatabase(env.DATABASE_URL);
