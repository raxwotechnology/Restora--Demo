const DAY = 86400000;
const localDate = value => new Date(new Date(value).getTime() + 330 * 60000).toISOString().slice(0, 10);
function reportRange(query) {
  let { startDate, endDate, month, year } = query;
  if (!startDate && !endDate) {
    if (!/^\d{4}$/.test(String(year)) || !Number.isInteger(Number(month)) || Number(month) < 1 || Number(month) > 12) throw new Error('Select a valid month and year or date range.');
    startDate = `${year}-${String(month).padStart(2, '0')}-01`;
    endDate = `${year}-${String(month).padStart(2, '0')}-${new Date(Date.UTC(Number(year), Number(month), 0)).getUTCDate()}`;
  }
  const valid = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && Number.isFinite(Date.parse(s)) && new Date(s).toISOString().slice(0, 10) === s;
  if (!valid(startDate) || !valid(endDate) || startDate > endDate) throw new Error('Select a valid start and end date.');
  const start = new Date(`${startDate}T00:00:00+05:30`);
  const end = new Date(new Date(`${endDate}T00:00:00+05:30`).getTime() + DAY - 1);
  if (end - start >= 366 * DAY) throw new Error('Select a range of 366 days or fewer.');
  return { start, end, startDate, endDate };
}
module.exports = { reportRange, localDate };
