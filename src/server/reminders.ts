import { definePlugin } from 'nitro';

import { sendReminders } from '@/features/reminders/lib/send-reminders';

const EVERY_15_MINUTES = 15 * 60 * 1000;

const run = async () => {
  try {
    await sendReminders();
  } catch (error) {
    console.error(error);
  }
};

export default definePlugin(() => {
  void run();

  setInterval(() => {
    void run();
  }, EVERY_15_MINUTES).unref();
});
