/** Daily exchange rates: ISO date → rate (units of quote per 1 base). */
export type DailyRates = Record<string, number>;

/**
 * Rate on a date, falling back to the closest earlier published day (weekends and
 * holidays have no fixing), then to the closest later one.
 */
export function rateOn(rates: DailyRates, date: string, sortedDates?: string[]): number | null {
  const day = date.slice(0, 10);
  if (rates[day] !== undefined) return rates[day];
  const dates = sortedDates ?? Object.keys(rates).sort();
  if (dates.length === 0) return null;
  let lo = 0;
  let hi = dates.length - 1;
  let best = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (dates[mid] <= day) {
      best = mid;
      lo = mid + 1;
    } else hi = mid - 1;
  }
  return rates[dates[best >= 0 ? best : 0]];
}
