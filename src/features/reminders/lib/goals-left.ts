import type { Direction } from '@/features/goals/lib/limit';
import type { Rhythm } from '@/features/goals/lib/periods';
import { addDays, brusselsDay } from '@/features/goals/lib/season';

interface ReminderGoal {
  rhythm: Rhythm;
  direction?: Direction;
  isShared: boolean;
  hasStarted: boolean;
  /** The amount of the current day, week or month, the user's own unless the group shares one total */
  amount: number;
  target: number;
}

const brusselsTime = (date: Date) =>
  date.toLocaleTimeString('sv-SE', {
    timeZone: 'Europe/Brussels',
    hour: '2-digit',
    minute: '2-digit',
  });

/** Whether the time of today's notification has come (HH:MM, Brussels time), and it is not sent yet. */
export const isDue = ({
  time,
  lastSentOn,
  now,
}: {
  time: string;
  lastSentOn: string | null;
  now: Date;
}) => lastSentOn !== brusselsDay(now) && brusselsTime(now) >= time;

/**
 * The number of goals left to do today. A daily goal counts every day, a weekly one on Sunday, a
 * monthly one on the last day of the month, a yearly one, a limit or a shared total never.
 */
export const goalsLeft = (goals: ReminderGoal[], today: string) => {
  const isSunday = new Date(today).getUTCDay() === 0;
  const isMonthEnd = addDays(today, 1).endsWith('-01');

  return goals.filter(
    goal =>
      goal.hasStarted &&
      goal.direction !== 'less' &&
      !goal.isShared &&
      (goal.rhythm === 'daily' ||
        (goal.rhythm === 'weekly' && isSunday) ||
        (goal.rhythm === 'monthly' && isMonthEnd)) &&
      goal.amount < goal.target,
  ).length;
};
