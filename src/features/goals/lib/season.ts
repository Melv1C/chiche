const yearOf = (day: string) => Number(day.slice(0, 4));

/** The calendar day in Brussels, as YYYY-MM-DD: days follow that time zone for everyone. */
export const brusselsDay = (date: Date) =>
  date.toLocaleDateString('sv-SE', { timeZone: 'Europe/Brussels' });

/** The years a new goal may be for: the current one, and the next one in December. */
export const seasonsOpenOn = (today: string) => {
  const year = yearOf(today);

  return today.slice(5, 7) === '12' ? [year, year + 1] : [year];
};

/** The first day of a goal created today for `year`. */
export const startDateIn = (year: number, today: string) =>
  year === yearOf(today) ? today : `${year}-01-01`;

/** Whether a goal has started and has not ended: it ends on 31 December of the year it starts. */
export const acceptsEntries = (startDate: string, today: string) =>
  startDate <= today && yearOf(startDate) === yearOf(today);

export const addDays = (day: string, count: number) => {
  const date = new Date(day);

  date.setUTCDate(date.getUTCDate() + count);

  return date.toISOString().slice(0, 10);
};

/** The days whose amount can be changed, newest first: today and the 7 days before, within the goal's season. */
export const editableDays = (startDate: string, today: string) =>
  Array.from({ length: 8 }, (_, age) => addDays(today, -age)).filter(day =>
    acceptsEntries(startDate, day),
  );
