import { brusselsDay } from '@/features/goals/lib/season';

interface ReminderGoal {
  rhythm: 'daily' | 'weekly' | 'yearly';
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

/**
 * The number of goals to remind the user of now: 0 before `time` (HH:MM, Brussels time) or once
 * reminded today. A daily goal counts every day, a weekly one on Sunday, a yearly one or a shared
 * total never.
 */
export const goalsLeft = ({
  goals,
  time,
  lastSentOn,
  now,
}: {
  goals: ReminderGoal[];
  time: string;
  lastSentOn: string | null;
  now: Date;
}) => {
  const today = brusselsDay(now);

  if (lastSentOn === today || brusselsTime(now) < time) {
    return 0;
  }

  const isSunday = new Date(today).getUTCDay() === 0;

  return goals.filter(
    goal =>
      goal.hasStarted &&
      !goal.isShared &&
      (goal.rhythm === 'daily' || (goal.rhythm === 'weekly' && isSunday)) &&
      goal.amount < goal.target,
  ).length;
};
