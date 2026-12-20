export const yearOf = (day: string) => Number(day.slice(0, 4));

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

/** The year a goal is shown for on `day`: a goal that has not started shows its first one. */
export const seasonOn = (startDate: string, day: string) =>
  yearOf(startDate > day ? startDate : day);

export const addDays = (day: string, count: number) => {
  const date = new Date(day);

  date.setUTCDate(date.getUTCDate() + count);

  return date.toISOString().slice(0, 10);
};
