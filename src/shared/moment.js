// A moment written out in the reader's language and time zone, such as "00:00, Saturday 6 February 2027".
import { t } from './i18n.js';

export const fill = (text, values) => text.replace(/\{(\w+)\}/g, (_, key) => values[key]);

export function momentText(at) {
  const lang = document.documentElement.lang;
  const parts = (options) =>
    Object.fromEntries(new Intl.DateTimeFormat(lang, options).formatToParts(at).map(({ type, value }) => [type, value]));
  const { weekday, day, month, year } = parts({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const { month: monthNumber } = parts({ month: 'numeric' });
  const time = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(at);
  const date = fill(t('countdown.date'), {
    // Vietnamese writes weekdays in lower case inside a sentence, keeping the number's name.
    weekday: weekday.replace(/^Thứ /, 'thứ ').replace('Chủ Nhật', 'Chủ nhật'),
    day: Number(day),
    month,
    monthNumber: Number(monthNumber.replace(/\D/g, '')),
    year,
  });
  return `${time}, ${date}`;
}
