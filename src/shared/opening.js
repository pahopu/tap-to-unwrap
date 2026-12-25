// Timed opening, for any gift. A link may carry `o`: the moment it opens, in seconds since 1970.
// It is a bit of fun, not a lock: the message is already in the link.

// Midnight in Vietnam as Tết Đinh Mùi begins: 6 February 2027, 00:00 (UTC+7).
export const TET_2027 = Date.parse('2027-02-06T00:00:00+07:00') / 1000;

// The year 2100. Anything later is a damaged link, not a plan.
export const MAX_OPENING = 4_102_444_800;

// Milliseconds since 1970; 0 when the link has no time; null when it has one that makes no sense.
export function parseOpening(value) {
  if (value === undefined) return 0;
  return Number.isInteger(value) && value > 0 && value <= MAX_OPENING ? value * 1000 : null;
}
