import WorkLog from '@/models/WorkLog';
import { shiftDate } from '@/lib/utils';

/**
 * Finds the day whose unfinished todos should move into `date`.
 * Todos only move to the next calendar day, so the source is exactly the
 * day before `date`. Older dates never pull todos backwards in time.
 */
export async function findCarrySource(date: string) {
  const later = await WorkLog.exists({ date: { $gt: date } });
  if (later) return null;
  return WorkLog.findOne({ date: shiftDate(date, -1) }).lean();
}
