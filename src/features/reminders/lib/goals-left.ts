import type { Direction } from '@/features/goals/lib/limit';
import { brusselsDay } from '@/features/goals/lib/season';

interface ReminderGoal {
  rhythm: 'daily' | 'weekly' | 'yearly';
  direction?: Direction;
  isShared: boolean;
  hasStarted: boolean;
  /** The amount of the current day or week, the user's own unless the group shares one total */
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
 * yearly one, a limit or a shared total never.
 */
export const goalsLeft = (goals: ReminderGoal[], today: string) => {
  const isSunday = new Date(today).getUTCDay() === 0;

  return goals.filter(
    goal =>
      goal.hasStarted &&
      goal.direction !== 'less' &&
      !goal.isShared &&
      (goal.rhythm === 'daily' || (goal.rhythm === 'weekly' && isSunday)) &&
      goal.amount < goal.target,
  ).length;
};
